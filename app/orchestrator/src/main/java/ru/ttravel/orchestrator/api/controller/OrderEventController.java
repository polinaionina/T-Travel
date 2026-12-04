package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.constraints.Positive;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import ru.ttravel.orchestrator.domain.data.OrderEvent;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.events.EventService;

import java.util.List;

@RestController
@RequestMapping("/orders/{orderId}")
public class OrderEventController {

    private final OrderRepository orderRepository;
    private final OrderComponentRepository componentRepository;
    private final ComponentAttemptRepository attemptRepository;
    private final EventService eventService;

    public OrderEventController(
            OrderRepository orderRepository,
            OrderComponentRepository componentRepository,
            ComponentAttemptRepository attemptRepository,
            EventService eventService
    ) {
        this.orderRepository = orderRepository;
        this.componentRepository = componentRepository;
        this.attemptRepository = attemptRepository;
        this.eventService = eventService;
    }

    /**
     * Получить события заказа.
     * Можно ограничить события конкретным компонентом.
     */
    @GetMapping("/events")
    public List<OrderEvent> getEvents(
            @PathVariable @Positive Long orderId,
            @RequestParam(required = false) Long componentId
    ) {
        ensureOrderExists(orderId);

        if (componentId == null) {
            return eventService.getOrderEvents(orderId);
        }

        boolean componentBelongsToOrder = componentRepository
                .findById(componentId)
                .filter(component ->
                        component.getTripOrder().getId().equals(orderId))
                .isPresent();

        if (!componentBelongsToOrder) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Компонент не найден"
            );
        }

        return eventService.getComponentEvents(orderId, componentId);
    }

    /**
     * Получить попытки операций по компоненту.
     */
    @GetMapping("/components/{componentId}/attempts")
    public List<ComponentAttempt> getAttempts(
            @PathVariable @Positive Long orderId,
            @PathVariable @Positive Long componentId
    ) {
        ensureOrderExists(orderId);

        boolean componentBelongsToOrder = componentRepository
                .findById(componentId)
                .filter(component ->
                        component.getTripOrder().getId().equals(orderId))
                .isPresent();

        if (!componentBelongsToOrder) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Компонент не найден"
            );
        }

        return attemptRepository.findByComponentIdOrderByStartedAtAsc(componentId);
    }

    private void ensureOrderExists(Long orderId) {
        if (!orderRepository.existsById(orderId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Заказ не найден"
            );
        }
    }
}