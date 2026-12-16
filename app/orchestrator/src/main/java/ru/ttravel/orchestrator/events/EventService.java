package ru.ttravel.orchestrator.events;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import ru.ttravel.orchestrator.api.sse.OrderEventSseService;
import ru.ttravel.orchestrator.domain.data.OrderEvent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.models.EventType;
import ru.ttravel.orchestrator.domain.repositories.OrderEventRepository;
import ru.ttravel.orchestrator.domain.repositories.OrderRepository;
import ru.ttravel.orchestrator.notification.NotificationMessages;
import ru.ttravel.orchestrator.notification.NotificationService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@Service
public class EventService {

    private final OrderEventRepository eventRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;
    private final OrderEventSseService sseService;
    private final ObjectMapper objectMapper;

    private static final Logger log = LoggerFactory.getLogger(EventService.class);

    public EventService(
            OrderEventRepository eventRepository,
            OrderRepository orderRepository,
            NotificationService notificationService,
            OrderEventSseService sseService,
            ObjectMapper objectMapper
    ) {
        this.eventRepository = eventRepository;
        this.orderRepository = orderRepository;
        this.notificationService = notificationService;
        this.sseService = sseService;
        this.objectMapper = objectMapper;
    }

    /**
     * Записывает новое событие в журнал заказа.
     */
    @Transactional
    public OrderEvent record(
            Long orderId,
            Long componentId,
            EventType eventType,
            String fromStatus,
            String toStatus,
            String reason,
            Object payload
    ) {
        OrderEvent event = new OrderEvent(
                orderId,
                componentId,
                eventType,
                fromStatus,
                toStatus,
                reason,
                payloadToString(payload)
        );

        log.debug("Event recorded: orderId={}, componentId={}, eventType={}, fromStatus={}, toStatus={}",
                orderId,
                componentId,
                eventType,
                fromStatus,
                toStatus
        );

        OrderEvent saved = eventRepository.save(event);

        sseService.sendEvent(
                saved.getOrderId(),
                saved.getId(),
                saved.getEventType().name(),
                saved.getComponentId(),
                saved.getFromStatus(),
                saved.getToStatus(),
                saved.getReason()
        );

        createNotificationIfNeeded(saved);

        return saved;
    }

    private String payloadToString(Object payload) {
        if (payload == null) {
            return null;
        }
        if (payload instanceof String s) {
            return s;
        }
        try {
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize event payload, using toString(): {}", payload, e);
            return payload.toString();
        }
    }

    private void createNotificationIfNeeded(OrderEvent event) {
        String message = switch (event.getEventType()) {
            case ORDER_CREATED -> NotificationMessages.orderCreated(event.getOrderId());
            case ORDER_CONFIRMED -> NotificationMessages.orderConfirmed(event.getOrderId());
            case ORDER_CANCELLED -> NotificationMessages.orderCancelled(event.getOrderId());
            case ACTION_REQUIRED -> NotificationMessages.actionRequired(
                    event.getOrderId(),
                    event.getReason()
            );
            default -> null;
        };

        if (message == null) {
            return;
        }

        TripOrder order = orderRepository.findById(event.getOrderId()).orElse(null);
        if (order == null) {
            return;
        }

        notificationService.createNotification(
                order.getUserId(),
                event.getOrderId(),
                event.getId(),
                message
        );
    }

    /**
     * Получает всю историю заказа.
     */
    @Transactional(readOnly = true)
    public List<OrderEvent> getOrderEvents(Long orderId) {
        return eventRepository.findByOrderIdOrderByIdAsc(orderId);
    }

    /**
     * Получает историю конкретного компонента заказа.
     */
    @Transactional(readOnly = true)
    public List<OrderEvent> getComponentEvents(
            Long orderId,
            Long componentId
    ) {
        return eventRepository
                .findByOrderIdAndComponentIdOrderByIdAsc(orderId, componentId);
    }
}
