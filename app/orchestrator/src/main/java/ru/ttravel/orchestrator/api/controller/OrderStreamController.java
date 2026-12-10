package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.constraints.Positive;
import org.springframework.http.MediaType;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import ru.ttravel.orchestrator.api.sse.OrderEventSseService;
import ru.ttravel.orchestrator.config.security.CurrentUser;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.order.OrderService;

@RestController
@RequestMapping("/orders/{orderId}")
@Validated
public class OrderStreamController {

    private final OrderService orderService;
    private final OrderEventSseService sseService;

    public OrderStreamController(
            OrderService orderService,
            OrderEventSseService sseService
    ) {
        this.orderService = orderService;
        this.sseService = sseService;
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(
            @PathVariable @Positive Long orderId
    ) throws OrchestratorException {
        // доступ только владельцу заказа
        orderService.getOrder(orderId, CurrentUser.id());

        return sseService.register(orderId);
    }
}
