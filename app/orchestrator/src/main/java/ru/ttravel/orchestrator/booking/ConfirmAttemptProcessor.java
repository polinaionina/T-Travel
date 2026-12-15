package ru.ttravel.orchestrator.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ConfirmRequest;
import ru.ttravel.contracts.supplier.response.ConfirmResponse;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.OrderComponent.ComponentItem;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;

import java.util.ArrayList;
import java.util.List;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.AttemptOperation;
import ru.ttravel.orchestrator.domain.models.AttemptResult;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.payment.PaymentService;
import ru.ttravel.orchestrator.providers.SupplierClient;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierRejectedException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierTimeoutException;

/**
 * Обрабатывает одну незавершённую попытку подтверждения компонента.
 * <p>
 * Выделен в отдельный бин, чтобы {@code @Async}/{@code @Transactional} применялись
 * через прокси (при self-invocation аннотации игнорируются).
 */
@Service
public class ConfirmAttemptProcessor {

    private static final Logger log = LoggerFactory.getLogger(ConfirmAttemptProcessor.class);

    private final ComponentAttemptRepository attemptRepository;
    private final OrderComponentRepository componentRepository;
    private final OrderRepository orderRepository;
    private final SupplierClient supplierClient;
    private final BookingService bookingService;
    private final PaymentService paymentService;

    private record ConfirmItemsResult(AttemptResult result, String reason) {
    }

    private ConfirmItemsResult confirmItems(
            TripOrder order,
            OrderComponent component,
            ComponentAttempt attempt
    ) {
        boolean anyFailed = false;
        boolean anyTimeout = false;
        String failureReason = null;
        List<ComponentItem> updatedItems = new ArrayList<>();

        for (int i = 0; i < component.getItems().size(); i++) {
            ComponentItem item = component.getItems().get(i);
            if (item.externalBookingId() == null) {
                updatedItems.add(item);
                continue;
            }

            ConfirmRequest request = new ConfirmRequest(
                    order.getId(),
                    component.getId(),
                    item.externalBookingId(),
                    attempt.getRequestId() + ":" + i
            );

            try {
                ConfirmResponse response = supplierClient.confirm(
                        component.getType().name(),
                        request
                );

                if (response.status() == SupplierOperationStatus.SUCCESS) {
                    updatedItems.add(new ComponentItem(
                            item.id(),
                            item.direction(),
                            item.offerId(),
                            item.passengers(),
                            ComponentStatus.CONFIRMED,
                            item.price(),
                            item.currency(),
                            item.externalBookingId()
                    ));
                } else {
                    anyFailed = true;
                    failureReason = response.error() != null
                            ? response.error().message()
                            : "Подтверждение участка отклонено поставщиком";
                    updatedItems.add(item);
                }
            } catch (SupplierTimeoutException e) {
                anyTimeout = true;
                failureReason = e.getMessage();
                updatedItems.add(item);
            } catch (SupplierRejectedException e) {
                anyFailed = true;
                failureReason = e.getMessage();
                updatedItems.add(item);
            } catch (SupplierException e) {
                anyTimeout = true;
                failureReason = e.getMessage();
                updatedItems.add(item);
            }
        }

        component.setItems(updatedItems);
        componentRepository.save(component);

        if (anyTimeout) {
            return new ConfirmItemsResult(AttemptResult.TIMEOUT, failureReason);
        }
        if (anyFailed) {
            return new ConfirmItemsResult(AttemptResult.FAILED, failureReason);
        }
        return new ConfirmItemsResult(AttemptResult.SUCCESS, null);
    }

    public ConfirmAttemptProcessor(
            ComponentAttemptRepository attemptRepository,
            OrderComponentRepository componentRepository,
            OrderRepository orderRepository,
            SupplierClient supplierClient,
            BookingService bookingService,
            PaymentService paymentService
    ) {
        this.attemptRepository = attemptRepository;
        this.componentRepository = componentRepository;
        this.orderRepository = orderRepository;
        this.supplierClient = supplierClient;
        this.bookingService = bookingService;
        this.paymentService = paymentService;
    }

    @Async("bookingTaskExecutor")
    @Transactional
    public void process(Long attemptId) {
        ComponentAttempt attempt = attemptRepository.findById(attemptId).orElse(null);
        if (attempt == null
                || attempt.getResult() != null
                || attempt.getOperation() != AttemptOperation.CONFIRM) {
            return;
        }

        OrderComponent component = componentRepository.findById(attempt.getComponentId())
                .orElse(null);
        if (component == null) {
            return;
        }

        TripOrder order = orderRepository.findWithComponentsById(component.getTripOrder().getId())
                .orElse(null);
        if (order == null) {
            return;
        }

        if (order.getStatus() != OrderStatus.CONFIRMING) {
            log.debug("Skipping confirm attempt: order is not CONFIRMING, orderId={}", order.getId());
            return;
        }

        log.info("Processing confirm attempt: orderId={}, componentId={}",
                order.getId(), component.getId());

        AttemptResult result;
        String reason;

        try {
            if (component.getItems() != null && !component.getItems().isEmpty()) {
                var confirmResult = confirmItems(order, component, attempt);
                result = confirmResult.result();
                reason = confirmResult.reason();
            } else {
                ConfirmRequest request = new ConfirmRequest(
                        order.getId(),
                        component.getId(),
                        component.getExternalBookingId(),
                        attempt.getRequestId()
                );
                ConfirmResponse response = supplierClient.confirm(
                        component.getType().name(),
                        request
                );

                if (response.status() == SupplierOperationStatus.SUCCESS) {
                    result = AttemptResult.SUCCESS;
                    reason = null;
                } else {
                    result = AttemptResult.FAILED;
                    reason = response.error() != null
                            ? response.error().message()
                            : "Подтверждение отклонено поставщиком";
                }
            }
        } catch (SupplierTimeoutException e) {
            result = AttemptResult.TIMEOUT;
            reason = e.getMessage();
        } catch (SupplierRejectedException e) {
            result = AttemptResult.FAILED;
            reason = e.getMessage();
        } catch (SupplierException e) {
            result = AttemptResult.TIMEOUT;
            reason = e.getMessage();
        }

        try {
            bookingService.handleConfirmationResult(
                    order.getId(),
                    order.getUserId(),
                    component.getId(),
                    attempt,
                    result,
                    reason
            );
        } catch (OrchestratorException e) {
            log.error("Failed to handle confirmation result: orderId={}, componentId={}",
                    order.getId(), component.getId(), e);
            return;
        }

        order = orderRepository.findById(order.getId()).orElse(null);
        if (order != null && order.getStatus() == OrderStatus.PAYMENT_PENDING) {
            try {
                paymentService.processPayment(order.getId());
            } catch (OrchestratorException e) {
                log.error("Failed to process payment: orderId={}", order.getId(), e);
            }
        }
    }
}
