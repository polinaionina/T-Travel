package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Min;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.orchestrator.booking.BookingService;
import ru.ttravel.orchestrator.booking.CompensationService;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.exceptions.OrderNotFoundException;
import ru.ttravel.orchestrator.domain.models.OrderStatus;
import ru.ttravel.orchestrator.order.OrderService;

import ru.ttravel.contracts.order.CreateOrderRequest;
import ru.ttravel.contracts.order.CancelOrderRequest;

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderService orderService;
    private final BookingService bookingService;
    private final CompensationService compensationService;

    public OrderController(
            OrderService orderService,
            BookingService bookingService,
            CompensationService compensationService
    ) {
        this.orderService = orderService;
        this.bookingService = bookingService;
        this.compensationService = compensationService;
    }

    /**
     * Создать заказ.
     * Повторный запрос с тем же Idempotency-Key возвращает существующий заказ.
     */
    @PostMapping
    public ResponseEntity<?> createOrder(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody CreateOrderRequest request
    ) throws OrchestratorException {

        // Этот метод нужно добавить в OrderService:
        // createOrder(userId, idempotencyKey) без currency и requestHash.
        OrderService.CreateOrderResult result =
                orderService.createOrder(request.userId(), idempotencyKey);

        HttpStatus status = result.created()
                ? HttpStatus.CREATED
                : HttpStatus.OK;

        return ResponseEntity.status(status).body(result.order());
    }

    /**
     * Получить заказ по ID.
     */
    @GetMapping("/{orderId}")
    public TripOrder getOrder(
            @PathVariable @Positive Long orderId
    ) throws OrderNotFoundException {
        return orderService.getOrder(orderId);
    }

    /**
     * Получить список заказов пользователя.
     */
    @GetMapping
    public Page<TripOrder> getOrders(
            @RequestParam @Positive Long userId,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) int size
    ) {
        var pageable = PageRequest.of(
                page,
                Math.min(size, 100),
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        return orderService.getUserOrders(userId, status, pageable);
    }

    /**
     * Запустить подтверждение заказа.
     * Повторный вызов в CONFIRMING не должен запускать второй процесс.
     */
    @PostMapping("/{orderId}/submit")
    public ResponseEntity<?> submitOrder(
            @PathVariable @Positive Long orderId
    ) throws OrchestratorException {

        TripOrder order = orderService.getOrder(orderId);

        if (order.getStatus() == OrderStatus.CONFIRMING) {
            return ResponseEntity.accepted().body(order);
        }
        
        ComponentAttempt attempt =
                bookingService.startBooking(orderId, order.getUserId());

        return ResponseEntity.accepted().body(
                new SubmitOrderResponse(order, attempt)
        );
    }

    /**
     * Отменить заказ.
     */
    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<Void> cancelOrder(
            @PathVariable @Positive Long orderId,
            @Valid @RequestBody CancelOrderRequest request
    ) throws OrchestratorException {

        TripOrder order = orderService.getOrder(orderId);

        compensationService.startCompensation(
                orderId,
                order.getUserId()
        );

        return ResponseEntity.accepted().build();
    }

    public record SubmitOrderResponse(
            TripOrder order,
            ComponentAttempt firstAttempt
    ) {}
}