package ru.ttravel.orchestrator.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.response.CancelResponse;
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
import ru.ttravel.orchestrator.providers.SupplierClient;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierRejectedException;
import ru.ttravel.orchestrator.providers.exceptions.SupplierTimeoutException;

/**
 * Обрабатывает одну незавершённую попытку отмены (компенсации) компонента.
 * <p>
 * Выделен в отдельный бин, чтобы {@code @Async}/{@code @Transactional} применялись
 * через прокси (при self-invocation аннотации игнорируются).
 */
@Service
public class CompensationAttemptProcessor {

    private static final Logger log = LoggerFactory.getLogger(CompensationAttemptProcessor.class);

    private final ComponentAttemptRepository attemptRepository;
    private final OrderComponentRepository componentRepository;
    private final OrderRepository orderRepository;
    private final SupplierClient supplierClient;
    private final CompensationService compensationService;
    private final ComponentProcessor componentProcessor;

    private record CancelItemsResult(AttemptResult result, String reason) {
    }

    private CancelItemsResult cancelItems(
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

            CancelRequest request = new CancelRequest(
                    order.getId(),
                    component.getId(),
                    item.externalBookingId(),
                    attempt.getRequestId() + ":" + i
            );

            try {
                CancelResponse response = supplierClient.cancel(
                        component.getType().name(),
                        request
                );

                if (response.status() == SupplierOperationStatus.SUCCESS) {
                    updatedItems.add(new ComponentItem(
                            item.id(),
                            item.direction(),
                            item.offerId(),
                            item.passengers(),
                            ComponentStatus.CANCELLED,
                            item.price(),
                            item.currency(),
                            item.externalBookingId()
                    ));
                } else {
                    anyFailed = true;
                    failureReason = response.error() != null
                            ? response.error().message()
                            : "Отмена участка отклонена поставщиком";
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
            return new CancelItemsResult(AttemptResult.TIMEOUT, failureReason);
        }
        if (anyFailed) {
            return new CancelItemsResult(AttemptResult.FAILED, failureReason);
        }
        return new CancelItemsResult(AttemptResult.SUCCESS, null);
    }

    public CompensationAttemptProcessor(
            ComponentAttemptRepository attemptRepository,
            OrderComponentRepository componentRepository,
            OrderRepository orderRepository,
            SupplierClient supplierClient,
            CompensationService compensationService,
            ComponentProcessor componentProcessor
    ) {
        this.attemptRepository = attemptRepository;
        this.componentRepository = componentRepository;
        this.orderRepository = orderRepository;
        this.supplierClient = supplierClient;
        this.compensationService = compensationService;
        this.componentProcessor = componentProcessor;
    }

    @Async("bookingTaskExecutor")
    @Transactional
    public void process(Long attemptId) {
        ComponentAttempt attempt = attemptRepository.findById(attemptId).orElse(null);
        if (attempt == null
                || attempt.getResult() != null
                || attempt.getOperation() != AttemptOperation.CANCEL) {
            return;
        }

        OrderComponent component = componentRepository.findById(attempt.getComponentId())
                .orElse(null);
        if (component == null) {
            return;
        }

        TripOrder order = orderRepository.findById(component.getTripOrder().getId())
                .orElse(null);
        if (order == null) {
            return;
        }

        boolean isFailedConfirmCompensation = component.getStatus() == ComponentStatus.COMPENSATING
                && (order.getStatus() == OrderStatus.CONFIRMING
                        || order.getStatus() == OrderStatus.ACTION_REQUIRED);

        if (order.getStatus() != OrderStatus.CANCELLING
                && order.getStatus() != OrderStatus.DRAFT
                && order.getStatus() != OrderStatus.PAYMENT_FAILED
                && !isFailedConfirmCompensation) {
            log.debug("Skipping cancel attempt: order status={}, orderId={}",
                    order.getStatus(), order.getId());
            return;
        }

        log.info("Processing cancel attempt: orderId={}, componentId={}",
                order.getId(), component.getId());

        AttemptResult result;
        String reason;

        try {
            if (component.getItems() != null && !component.getItems().isEmpty()) {
                var cancelResult = cancelItems(order, component, attempt);
                result = cancelResult.result();
                reason = cancelResult.reason();
            } else {
                CancelRequest request = new CancelRequest(
                        order.getId(),
                        component.getId(),
                        component.getExternalBookingId(),
                        attempt.getRequestId()
                );
                CancelResponse response = supplierClient.cancel(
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
                            : "Отмена отклонена поставщиком";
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
            if (isFailedConfirmCompensation) {
                componentProcessor.completeCancel(
                        component.getId(),
                        attempt,
                        result,
                        reason
                );
            } else {
                compensationService.handleCancellationResult(
                        order.getId(),
                        order.getUserId(),
                        component.getId(),
                        attempt,
                        result,
                        reason
                );
            }
        } catch (OrchestratorException e) {
            log.error("Failed to handle cancellation result: orderId={}, componentId={}",
                    order.getId(), component.getId(), e);
        }
    }
}
