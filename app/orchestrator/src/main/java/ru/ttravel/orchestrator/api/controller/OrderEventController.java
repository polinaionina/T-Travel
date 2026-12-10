package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.constraints.Positive;

import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.contracts.order.ComponentAttemptDto;
import ru.ttravel.contracts.order.OrderEventDto;
import ru.ttravel.orchestrator.api.mapper.OrderEventMapper;
import ru.ttravel.orchestrator.config.security.CurrentUser;
import ru.ttravel.orchestrator.domain.exceptions.ComponentNotFoundException;
import ru.ttravel.orchestrator.domain.exceptions.OrchestratorException;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderComponentRepository;
import ru.ttravel.orchestrator.events.EventService;
import ru.ttravel.orchestrator.order.OrderService;

import java.util.List;

@RestController
@RequestMapping("/orders/{orderId}")
@Validated
public class OrderEventController {

    private final OrderService orderService;
    private final OrderComponentRepository componentRepository;
    private final ComponentAttemptRepository attemptRepository;
    private final EventService eventService;
    private final OrderEventMapper orderEventMapper;

    public OrderEventController(
            OrderService orderService,
            OrderComponentRepository componentRepository,
            ComponentAttemptRepository attemptRepository,
            EventService eventService,
            OrderEventMapper orderEventMapper
    ) {
        this.orderService = orderService;
        this.componentRepository = componentRepository;
        this.attemptRepository = attemptRepository;
        this.eventService = eventService;
        this.orderEventMapper = orderEventMapper;
    }

    /**
     * Получить события заказа. Доступно только владельцу заказа.
     * Можно ограничить события конкретным компонентом.
     */
    @GetMapping("/events")
    public List<OrderEventDto> getEvents(
            @PathVariable @Positive Long orderId,
            @RequestParam(required = false) Long componentId
    ) throws OrchestratorException {
        ensureOrderOwner(orderId);

        if (componentId == null) {
            return eventService.getOrderEvents(orderId).stream()
                    .map(orderEventMapper::toDto)
                    .toList();
        }

        ensureComponentBelongsToOrder(orderId, componentId);

        return eventService.getComponentEvents(orderId, componentId).stream()
                .map(orderEventMapper::toDto)
                .toList();
    }

    /**
     * Получить попытки операций по компоненту. Доступно только владельцу заказа.
     */
    @GetMapping("/components/{componentId}/attempts")
    public List<ComponentAttemptDto> getAttempts(
            @PathVariable @Positive Long orderId,
            @PathVariable @Positive Long componentId
    ) throws OrchestratorException {
        ensureOrderOwner(orderId);
        ensureComponentBelongsToOrder(orderId, componentId);

        return orderEventMapper.toAttemptDtos(
                attemptRepository.findByComponentIdOrderByStartedAtAsc(componentId)
        );
    }

    private void ensureComponentBelongsToOrder(Long orderId, Long componentId)
            throws ComponentNotFoundException {
        boolean componentBelongsToOrder = componentRepository
                .findById(componentId)
                .filter(component ->
                        component.getTripOrder().getId().equals(orderId))
                .isPresent();

        if (!componentBelongsToOrder) {
            throw new ComponentNotFoundException(componentId);
        }
    }

    private void ensureOrderOwner(Long orderId) throws OrchestratorException {
        // выбрасывает OrderNotFoundException, если заказ не найден или принадлежит другому пользователю
        orderService.getOrder(orderId, CurrentUser.id());
    }
}
