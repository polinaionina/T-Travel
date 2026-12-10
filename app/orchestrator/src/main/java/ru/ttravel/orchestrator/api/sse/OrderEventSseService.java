package ru.ttravel.orchestrator.api.sse;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class OrderEventSseService {

    private static final Logger log = LoggerFactory.getLogger(OrderEventSseService.class);

    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper;

    public OrderEventSseService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public SseEmitter register(Long orderId) {
        SseEmitter emitter = new SseEmitter(0L);
        List<SseEmitter> orderEmitters = emitters
                .computeIfAbsent(orderId, k -> new CopyOnWriteArrayList<>());
        orderEmitters.add(emitter);

        Runnable remove = () -> orderEmitters.remove(emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(error -> remove.run());

        return emitter;
    }

    public void sendEvent(
            Long orderId,
            Long eventId,
            String eventType,
            Long componentId,
            String fromStatus,
            String toStatus,
            String reason
    ) {
        List<SseEmitter> orderEmitters = emitters.get(orderId);
        if (orderEmitters == null || orderEmitters.isEmpty()) {
            return;
        }

        // LinkedHashMap допускает null-значения (Map.of — нет), а поля бывают null
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("id", eventId);
        payload.put("orderId", orderId);
        payload.put("componentId", componentId);
        payload.put("eventType", eventType);
        payload.put("fromStatus", fromStatus);
        payload.put("toStatus", toStatus);
        payload.put("reason", reason);
        payload.put("createdAt", java.time.OffsetDateTime.now(ZoneOffset.UTC).toString());

        SseEmitter.SseEventBuilder event = SseEmitter.event()
                .name("order-event")
                .data(payload);

        orderEmitters.removeIf(emitter -> {
            try {
                emitter.send(event);
                return false;
            } catch (IOException e) {
                log.debug("Removing broken SSE emitter for orderId={}", orderId);
                return true;
            }
        });
    }

    public ObjectMapper getObjectMapper() {
        return objectMapper;
    }
}
