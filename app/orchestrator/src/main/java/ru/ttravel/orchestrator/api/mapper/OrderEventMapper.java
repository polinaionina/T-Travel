package ru.ttravel.orchestrator.api.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import ru.ttravel.contracts.order.ComponentAttemptDto;
import ru.ttravel.contracts.order.OrderEventDto;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderEvent;

import java.time.ZoneOffset;
import java.util.List;

@Component
public class OrderEventMapper {

    private final ObjectMapper objectMapper;

    public OrderEventMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public OrderEventDto toDto(OrderEvent event) {
        return new OrderEventDto(
                event.getId(),
                event.getOrderId(),
                event.getComponentId(),
                event.getEventType().name(),
                event.getFromStatus(),
                event.getToStatus(),
                event.getReason(),
                parsePayload(event.getPayload()),
                event.getCreatedAt().atOffset(ZoneOffset.UTC)
        );
    }

    public List<ComponentAttemptDto> toAttemptDtos(List<ComponentAttempt> attempts) {
        int[] counter = { 1 };
        return attempts.stream()
                .map(attempt -> toAttemptDto(attempt, counter[0]++))
                .toList();
    }

    public ComponentAttemptDto toAttemptDto(ComponentAttempt attempt, int attemptNumber) {
        return new ComponentAttemptDto(
                attempt.getId(),
                attempt.getComponentId(),
                attempt.getOperation().name(),
                attempt.getRequestId(),
                attempt.getResult() == null ? null : attempt.getResult().name(),
                attempt.getError(),
                attempt.getStartedAt().atOffset(ZoneOffset.UTC),
                attempt.getFinishedAt() == null
                        ? null
                        : attempt.getFinishedAt().atOffset(ZoneOffset.UTC)
        );
    }

    private Object parsePayload(String payload) {
        if (payload == null || payload.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readValue(payload, Object.class);
        } catch (JsonProcessingException e) {
            return payload;
        }
    }
}
