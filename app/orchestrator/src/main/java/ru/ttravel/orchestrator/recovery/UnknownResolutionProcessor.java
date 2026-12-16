package ru.ttravel.orchestrator.recovery;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.request.BookingStatusRequest;
import ru.ttravel.contracts.supplier.response.BookingStatusResponse;
import ru.ttravel.orchestrator.booking.BookingService;
import ru.ttravel.orchestrator.booking.CompensationService;
import ru.ttravel.orchestrator.booking.ComponentProcessor;
import ru.ttravel.orchestrator.booking.models.UnknownResolution;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.AttemptOperation;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.providers.SupplierClient;
import ru.ttravel.orchestrator.providers.exceptions.SupplierException;

import java.util.Optional;

/**
 * Разрешает неопределённое состояние одного компонента через проверку статуса
 * у поставщика. Выделен в отдельный бин, чтобы {@code @Async}/{@code @Transactional}
 * применялись через прокси (при self-invocation аннотации игнорируются).
 */
@Service
public class UnknownResolutionProcessor {

    private static final Logger log = LoggerFactory.getLogger(UnknownResolutionProcessor.class);

    private final OrderComponentRepository componentRepository;
    private final ComponentAttemptRepository attemptRepository;
    private final OrderRepository orderRepository;
    private final SupplierClient supplierClient;
    private final ComponentProcessor componentProcessor;
    private final BookingService bookingService;
    private final CompensationService compensationService;

    public UnknownResolutionProcessor(
            OrderComponentRepository componentRepository,
            ComponentAttemptRepository attemptRepository,
            OrderRepository orderRepository,
            SupplierClient supplierClient,
            ComponentProcessor componentProcessor,
            BookingService bookingService,
            CompensationService compensationService
    ) {
        this.componentRepository = componentRepository;
        this.attemptRepository = attemptRepository;
        this.orderRepository = orderRepository;
        this.supplierClient = supplierClient;
        this.componentProcessor = componentProcessor;
        this.bookingService = bookingService;
        this.compensationService = compensationService;
    }

    @Async("bookingTaskExecutor")
    @Transactional
    public void resolve(Long componentId) {
        OrderComponent component = componentRepository.findById(componentId).orElse(null);
        if (component == null || component.getStatus() != ComponentStatus.UNKNOWN) {
            return;
        }

        TripOrder order = orderRepository.findById(component.getTripOrder().getId()).orElse(null);
        if (order == null) {
            return;
        }

        Optional<ComponentAttempt> originalAttemptOpt = attemptRepository
                .findFirstByComponentIdAndOperationNotOrderByStartedAtDesc(
                        componentId,
                        AttemptOperation.STATUS
                );

        if (originalAttemptOpt.isEmpty()) {
            log.warn("Cannot resolve UNKNOWN component without original attempt: componentId={}", componentId);
            return;
        }

        ComponentAttempt originalAttempt = originalAttemptOpt.get();
        AttemptOperation originalOperation = originalAttempt.getOperation();

        SupplierBookingStatus supplierStatus;
        try {
            if (component.getExternalBookingId() == null || component.getExternalBookingId().isBlank()) {
                String reserveRequestId = originalAttempt.getRequestId();
                if (reserveRequestId == null || reserveRequestId.isBlank()) {
                    log.warn("Cannot resolve UNKNOWN component without externalBookingId or requestId: componentId={}", componentId);
                    return;
                }
                log.info("Resolving UNKNOWN component by requestId: componentId={}, requestId={}", componentId, reserveRequestId);
                BookingStatusResponse response = supplierClient.statusByRequestId(
                        component.getType().name(),
                        reserveRequestId
                );
                supplierStatus = response.status();
            } else {
                BookingStatusRequest request = new BookingStatusRequest(
                        order.getId(),
                        component.getId(),
                        component.getExternalBookingId(),
                        order.getId() + ":" + component.getId() + ":STATUS"
                );
                BookingStatusResponse response = supplierClient.status(
                        component.getType().name(),
                        request
                );
                supplierStatus = response.status();
            }
        } catch (SupplierException e) {
            log.warn("Failed to check supplier status: componentId={}", componentId, e);
            return;
        }

        UnknownResolution resolution = mapStatus(originalOperation, supplierStatus);
        if (resolution == UnknownResolution.STILL_UNKNOWN) {
            log.debug("Status still unknown: componentId={}, supplierStatus={}",
                    componentId, supplierStatus);
            return;
        }

        try {
            componentProcessor.resolveUnknown(
                    componentId,
                    originalOperation,
                    resolution,
                    component.getExternalBookingId(),
                    "Разрешение статуса по запросу поставщика: " + supplierStatus
            );
        } catch (OrchestratorException e) {
            log.error("Failed to resolve UNKNOWN component: componentId={}", componentId, e);
            return;
        }

        component = componentRepository.findById(componentId).orElse(null);
        if (component == null) {
            return;
        }

        if (order.getStatus() == OrderStatus.CONFIRMING
                && component.getStatus() == ComponentStatus.CONFIRMED) {
            try {
                bookingService.startBooking(order.getId(), order.getUserId());
            } catch (OrchestratorException e) {
                log.error("Failed to continue booking after resolution: orderId={}", order.getId(), e);
            }
        }

        if (order.getStatus() == OrderStatus.CANCELLING
                && component.getStatus() == ComponentStatus.CANCELLED) {
            try {
                compensationService.startCompensation(order.getId(), order.getUserId());
            } catch (OrchestratorException e) {
                log.error("Failed to continue compensation after resolution: orderId={}", order.getId(), e);
            }
        }
    }

    private UnknownResolution mapStatus(
            AttemptOperation operation,
            SupplierBookingStatus status
    ) {
        return switch (operation) {
            case RESERVE -> switch (status) {
                case RESERVED, CONFIRMED -> UnknownResolution.RESERVED;
                case CANCELLED, NOT_FOUND -> UnknownResolution.NOT_FOUND;
                case UNKNOWN -> UnknownResolution.STILL_UNKNOWN;
            };
            case CONFIRM -> switch (status) {
                case CONFIRMED -> UnknownResolution.CONFIRMED;
                case RESERVED, CANCELLED, NOT_FOUND -> UnknownResolution.NOT_FOUND;
                case UNKNOWN -> UnknownResolution.STILL_UNKNOWN;
            };
            case CANCEL -> switch (status) {
                case CANCELLED, NOT_FOUND -> UnknownResolution.CANCELLED;
                case RESERVED -> UnknownResolution.RESERVED;
                case CONFIRMED -> UnknownResolution.CONFIRMED;
                case UNKNOWN -> UnknownResolution.STILL_UNKNOWN;
            };
            default -> UnknownResolution.STILL_UNKNOWN;
        };
    }
}
