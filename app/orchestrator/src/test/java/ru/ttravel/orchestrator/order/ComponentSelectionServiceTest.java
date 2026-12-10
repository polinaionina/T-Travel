package ru.ttravel.orchestrator.order;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import ru.ttravel.contracts.order.OrderDto;
import ru.ttravel.contracts.supplier.models.SupplierBookingStatus;
import ru.ttravel.contracts.supplier.models.SupplierOperationStatus;
import ru.ttravel.contracts.supplier.request.ReserveRequest;
import ru.ttravel.contracts.supplier.response.ReserveResponse;
import ru.ttravel.orchestrator.api.mapper.OrderMapper;
import ru.ttravel.orchestrator.booking.ComponentProcessor;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.ComponentType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.providers.SupplierClient;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ComponentSelectionServiceTest {

    private final OrderRepository orderRepository = mock(OrderRepository.class);
    private final OrderComponentRepository componentRepository = mock(OrderComponentRepository.class);
    private final ComponentProcessor componentProcessor = mock(ComponentProcessor.class);
    private final SupplierClient supplierClient = mock(SupplierClient.class);
    private final ComponentAttemptRepository attemptRepository = mock(ComponentAttemptRepository.class);
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final OrderMapper orderMapper = new OrderMapper(objectMapper, attemptRepository);

    private final PlatformTransactionManager transactionManager =
            mock(PlatformTransactionManager.class);

    private final ComponentSelectionService service;

    ComponentSelectionServiceTest() {
        when(transactionManager.getTransaction(any()))
                .thenReturn(new SimpleTransactionStatus());

        service = new ComponentSelectionService(
                orderRepository,
                componentRepository,
                componentProcessor,
                supplierClient,
                orderMapper,
                objectMapper,
                transactionManager
        );
    }

    private TripOrder order;

    @BeforeEach
    void setUp() {
        order = new TripOrder(1L, "RUB", "idem-key", "hash");
        ReflectionTestUtils.setField(order, "id", 10L);
        ReflectionTestUtils.setField(order, "createdAt", Instant.now());
        ReflectionTestUtils.setField(order, "updatedAt", Instant.now());
        when(orderRepository.findWithComponentsById(10L)).thenReturn(Optional.of(order));
    }

    @Test
    void selectsFlightAndReservesIt() throws OrchestratorException {
        Map<String, Object> offer = Map.of(
                "departureAirport", "SVO",
                "arrivalAirport", "AER",
                "flightNumber", "SU1001"
        );

        OrderComponent component = new OrderComponent(
                ComponentType.FLIGHT, 0L, "RUB", "1001", "{}"
        );
        ReflectionTestUtils.setField(component, "id", 101L);
        order.addComponent(component);
        when(componentRepository.findById(101L)).thenReturn(Optional.of(component));

        when(componentRepository.save(any(OrderComponent.class))).thenAnswer(invocation -> {
            OrderComponent saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 101L);
            return saved;
        });

        ru.ttravel.orchestrator.domain.data.ComponentAttempt attempt =
                new ru.ttravel.orchestrator.domain.data.ComponentAttempt(
                        101L,
                        ru.ttravel.orchestrator.domain.models.AttemptOperation.RESERVE,
                        "10:101:RESERVE"
                );
        when(componentProcessor.startReserve(101L)).thenReturn(attempt);

        when(supplierClient.reserve(eq("FLIGHT"), any(ReserveRequest.class))).thenReturn(
                new ReserveResponse(
                        SupplierOperationStatus.SUCCESS,
                        SupplierBookingStatus.RESERVED,
                        "ext-1001",
                        500000L,
                        "RUB",
                        null
                )
        );

        OrderDto result = service.selectComponent(10L, 1L, ComponentType.FLIGHT, "1001", offer);

        assertEquals(OrderStatus.DRAFT.name(), result.status());
        assertEquals(1, result.components().size());

        verify(componentProcessor).startReserve(101L);
        verify(componentProcessor).completeReserve(
                eq(101L),
                eq(attempt),
                eq(ru.ttravel.orchestrator.domain.models.AttemptResult.SUCCESS),
                eq("ext-1001"),
                isNull()
        );
        verify(supplierClient).reserve(eq("FLIGHT"), any(ReserveRequest.class));
    }
}
