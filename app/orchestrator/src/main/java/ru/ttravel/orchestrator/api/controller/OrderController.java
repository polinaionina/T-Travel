package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.contracts.booking.PassengerListRequest;
import ru.ttravel.contracts.order.CancelOrderRequest;
import ru.ttravel.contracts.order.CreateOrderRequest;
import ru.ttravel.contracts.order.OrderDto;
import ru.ttravel.contracts.order.SelectComponentRequest;
import ru.ttravel.orchestrator.api.mapper.OrderMapper;
import ru.ttravel.orchestrator.booking.BookingService;
import ru.ttravel.orchestrator.booking.CompensationService;
import ru.ttravel.orchestrator.config.security.CurrentUser;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.InvalidRequestException;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.models.ComponentType;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.order.ComponentSelectionService;
import ru.ttravel.orchestrator.order.OrderService;

@RestController
@RequestMapping("/orders")
@Validated
public class OrderController {

    private final OrderService orderService;
    private final BookingService bookingService;
    private final CompensationService compensationService;
    private final ComponentSelectionService componentSelectionService;
    private final OrderMapper orderMapper;

    public OrderController(
            OrderService orderService,
            BookingService bookingService,
            CompensationService compensationService,
            ComponentSelectionService componentSelectionService,
            OrderMapper orderMapper
    ) {
        this.orderService = orderService;
        this.bookingService = bookingService;
        this.compensationService = compensationService;
        this.componentSelectionService = componentSelectionService;
        this.orderMapper = orderMapper;
    }

    /**
     * Создать заказ.
     * Владелец определяется по JWT; повторный запрос с тем же Idempotency-Key
     * возвращает существующий заказ.
     */
    @PostMapping
    public ResponseEntity<OrderDto> createOrder(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateOrderRequest request
    ) throws OrchestratorException {

        Long userId = CurrentUser.id();

        OrderService.CreateOrderResult result =
                orderService.createOrder(userId, idempotencyKey);

        HttpStatus status = result.created()
                ? HttpStatus.CREATED
                : HttpStatus.OK;

        return ResponseEntity.status(status).body(orderMapper.toDto(result.order()));
    }

    /**
     * Получить заказ по ID. Доступен только владельцу.
     */
    @GetMapping("/{orderId}")
    public OrderDto getOrder(
            @PathVariable @Positive Long orderId
    ) throws OrchestratorException {
        return orderMapper.toDto(orderService.getOrder(orderId, CurrentUser.id()));
    }

    /**
     * Получить список заказов текущего пользователя.
     */
    @GetMapping
    public Page<OrderDto> getOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) int size
    ) {
        var pageable = PageRequest.of(
                page,
                Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return orderService.getUserOrders(CurrentUser.id(), status, pageable)
                .map(orderMapper::toDto);
    }

    /**
     * Выбрать или заменить компонент поездки.
     */
    @PutMapping("/{orderId}/components/{type}")
    public ResponseEntity<OrderDto> selectComponent(
            @PathVariable @Positive Long orderId,
            @PathVariable String type,
            @Valid @RequestBody SelectComponentRequest request
    ) throws OrchestratorException {

        Long userId = CurrentUser.id();
        orderService.getOrder(orderId, userId);

        OrderDto updated = componentSelectionService.selectComponent(
                orderId,
                userId,
                parseComponentType(type),
                request.offerId(),
                request.offer()
        );

        return ResponseEntity.ok(updated);
    }

    /**
     * Запустить подтверждение заказа.
     * Повторный вызов в CONFIRMING не должен запускать второй процесс.
     */
    @PostMapping("/{orderId}/submit")
    public ResponseEntity<?> submitOrder(
            @PathVariable @Positive Long orderId
    ) throws OrchestratorException {

        Long userId = CurrentUser.id();
        TripOrder order = orderService.getOrder(orderId, userId);

        if (order.getStatus() == OrderStatus.CONFIRMING) {
            return ResponseEntity.accepted().body(orderMapper.toDto(order));
        }

        ComponentAttempt attempt =
                bookingService.startBooking(orderId, userId);

        TripOrder updated = orderService.getOrder(orderId, userId);

        return ResponseEntity.accepted().body(
                new SubmitOrderResponse(orderMapper.toDto(updated), attempt)
        );
    }

    /**
     * Сохранить данные пассажиров заказа.
     */
    @PutMapping("/{orderId}/passengers")
    public ResponseEntity<Void> savePassengers(
            @PathVariable @Positive Long orderId,
            @Valid @RequestBody PassengerListRequest request
    ) throws OrchestratorException {
        orderService.getOrder(orderId, CurrentUser.id());
        return ResponseEntity.noContent().build();
    }

    /**
     * Отменить заказ.
     */
    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<OrderDto> cancelOrder(
            @PathVariable @Positive Long orderId,
            @Valid @RequestBody CancelOrderRequest request
    ) throws OrchestratorException {

        Long userId = CurrentUser.id();
        orderService.getOrder(orderId, userId);

        compensationService.startCompensation(orderId, userId);

        TripOrder updated = orderService.getOrder(orderId, userId);

        return ResponseEntity.accepted().body(orderMapper.toDto(updated));
    }

    private ComponentType parseComponentType(String type) throws InvalidRequestException {
        try {
            return ComponentType.valueOf(type);
        } catch (IllegalArgumentException e) {
            throw new InvalidRequestException("Неверный тип компонента: " + type);
        }
    }

    public record SubmitOrderResponse(
            OrderDto order,
            ComponentAttempt firstAttempt
    ) {}
}
