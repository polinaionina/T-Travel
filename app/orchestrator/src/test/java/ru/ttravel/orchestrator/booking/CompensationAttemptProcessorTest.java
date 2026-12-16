package ru.ttravel.orchestrator.booking;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.CancelRequest;
import ru.ttravel.contracts.supplier.response.CancelResponse;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.models.AttemptOperation;
import ru.ttravel.orchestrator.domain.models.AttemptResult;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.models.ComponentType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.providers.SupplierClient;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CompensationAttemptProcessorTest {

    private final ComponentAttemptRepository attemptRepository = mock(ComponentAttemptRepository.class);
    private final OrderComponentRepository componentRepository = mock(OrderComponentRepository.class);
    private final OrderRepository orderRepository = mock(OrderRepository.class);
    private final SupplierClient supplierClient = mock(SupplierClient.class);
    private final CompensationService compensationService = mock(CompensationService.class);
    private final ComponentProcessor componentProcessor = mock(ComponentProcessor.class);

    private final CompensationAttemptProcessor processor = new CompensationAttemptProcessor(
            attemptRepository,
            componentRepository,
            orderRepository,
            supplierClient,
            compensationService,
            componentProcessor
    );

    private TripOrder order;
    private OrderComponent component;
    private ComponentAttempt attempt;

    private void setUp(OrderStatus orderStatus, ComponentStatus componentStatus) {
        order = new TripOrder(10L, "RUB", "key", "hash");
        ReflectionTestUtils.setField(order, "id", 1L);
        order.changeStatus(orderStatus);

        component = new OrderComponent(ComponentType.HOTEL, 2000, "RUB", "hotel", "{}");
        ReflectionTestUtils.setField(component, "id", 12L);
        ReflectionTestUtils.setField(component, "tripOrder", order);
        component.changeStatus(componentStatus);
        component.setExternalBookingId("EXT-12");

        attempt = new ComponentAttempt(12L, AttemptOperation.CANCEL, "1:12:CANCEL");
        ReflectionTestUtils.setField(attempt, "id", 100L);

        when(attemptRepository.findById(100L)).thenReturn(Optional.of(attempt));
        when(componentRepository.findById(12L)).thenReturn(Optional.of(component));
        when(orderRepository.findById(1L)).thenReturn(Optional.of(order));
        when(supplierClient.cancel(eq("HOTEL"), any(CancelRequest.class)))
                .thenReturn(new CancelResponse(SupplierOperationStatus.SUCCESS, null, null));
    }

    @Test
    void cancellationInCancellingOrderCallsCompensationService() throws Exception {
        setUp(OrderStatus.CANCELLING, ComponentStatus.COMPENSATING);

        processor.process(100L);

        verify(supplierClient).cancel(eq("HOTEL"), any(CancelRequest.class));
        verify(compensationService).handleCancellationResult(
                1L, 10L, 12L, attempt, AttemptResult.SUCCESS, null
        );
        verify(componentProcessor, never()).completeCancel(anyLong(), any(), any(), any());
    }

    @Test
    void cancellationAfterFailedConfirmCallsComponentProcessorOnly() throws Exception {
        setUp(OrderStatus.CONFIRMING, ComponentStatus.COMPENSATING);

        processor.process(100L);

        verify(supplierClient).cancel(eq("HOTEL"), any(CancelRequest.class));
        verify(componentProcessor).completeCancel(12L, attempt, AttemptResult.SUCCESS, null);
        verify(compensationService, never()).handleCancellationResult(anyLong(), anyLong(), anyLong(),
                any(), any(), any());
    }

    @Test
    void cancellationInActionRequiredAfterFailedConfirmCallsComponentProcessorOnly() throws Exception {
        setUp(OrderStatus.ACTION_REQUIRED, ComponentStatus.COMPENSATING);

        processor.process(100L);

        verify(supplierClient).cancel(eq("HOTEL"), any(CancelRequest.class));
        verify(componentProcessor).completeCancel(12L, attempt, AttemptResult.SUCCESS, null);
        verify(compensationService, never()).handleCancellationResult(anyLong(), anyLong(), anyLong(),
                any(), any(), any());
    }

    @Test
    void cancellationIsSkippedForConfirmedComponentInConfirmingOrder() {
        setUp(OrderStatus.CONFIRMING, ComponentStatus.CONFIRMED);

        processor.process(100L);

        verify(supplierClient, never()).cancel(anyString(), any());
        verifyNoInteractions(compensationService, componentProcessor);
    }
}
