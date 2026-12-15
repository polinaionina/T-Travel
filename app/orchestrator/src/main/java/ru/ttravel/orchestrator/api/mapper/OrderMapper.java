package ru.ttravel.orchestrator.api.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import ru.ttravel.contracts.offer.OfferType;
import ru.ttravel.contracts.order.ComponentItemDto;
import ru.ttravel.contracts.order.OrderComponentDto;
import ru.ttravel.contracts.order.OrderDto;
import ru.ttravel.orchestrator.domain.data.ComponentAttempt;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;
import ru.ttravel.orchestrator.domain.models.AttemptResult;
import ru.ttravel.orchestrator.domain.models.ComponentStatus;
import ru.ttravel.orchestrator.domain.repositories.ComponentAttemptRepository;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;

@Component
public class OrderMapper {

    private final ObjectMapper objectMapper;
    private final ComponentAttemptRepository attemptRepository;

    public OrderMapper(
            ObjectMapper objectMapper,
            ComponentAttemptRepository attemptRepository
    ) {
        this.objectMapper = objectMapper;
        this.attemptRepository = attemptRepository;
    }

    public OrderDto toDto(TripOrder order) {
        List<OrderComponent> active = order.activeComponents();

        String actionRequiredFor = order.getActionRequiredFor();
        Long actionRequiredComponentId = order.getActionRequiredComponentId();

        if (actionRequiredFor == null) {
            OrderComponent failed = active.stream()
                    .filter(component ->
                            component.getStatus() == ComponentStatus.FAILED
                                    || component.getStatus() == ComponentStatus.CANCELLED
                    )
                    .min(Comparator.comparingLong(OrderComponent::getStepNo))
                    .orElse(null);
            if (failed != null) {
                actionRequiredFor = failed.getType().name();
                actionRequiredComponentId = failed.getId();
            }
        }

        Instant holdUntil = active.stream()
                .filter(component -> component.getStatus() == ComponentStatus.RESERVED)
                .map(OrderComponent::getDeadlineAt)
                .filter(deadline -> deadline != null)
                .min(Instant::compareTo)
                .orElse(null);

        return new OrderDto(
                order.getId(),
                order.getUserId(),
                order.getStatus().name(),
                order.getTotalPrice(),
                order.getCurrency(),
                order.getFailureReason(),
                actionRequiredFor,
                actionRequiredComponentId,
                order.getTitle(),
                order.getDestination(),
                order.getDateFrom(),
                order.getDateTo(),
                holdUntil == null ? null : holdUntil.atOffset(ZoneOffset.UTC),
                order.getCreatedAt().atOffset(ZoneOffset.UTC),
                order.getUpdatedAt().atOffset(ZoneOffset.UTC),
                active.stream()
                        .map(this::toComponentDto)
                        .toList()
        );
    }

    public OrderComponentDto toComponentDto(OrderComponent component) {
        List<ComponentAttempt> attempts = attemptRepository
                .findByComponentIdOrderByStartedAtAsc(component.getId());

        Integer attemptsCount = attempts.size();

        String lastError = attempts.stream()
                .filter(attempt -> attempt.getResult() != AttemptResult.SUCCESS)
                .filter(attempt -> attempt.getError() != null && !attempt.getError().isBlank())
                .max(Comparator.comparing(ComponentAttempt::getStartedAt))
                .map(ComponentAttempt::getError)
                .orElse(null);

        return new OrderComponentDto(
                component.getId(),
                OfferType.valueOf(component.getType().name()),
                Math.toIntExact(component.getStepNo()),
                component.getStatus().name(),
                component.getPrice(),
                component.getCurrency(),
                component.getProviderOfferId(),
                component.getExternalBookingId(),
                component.getDeadlineAt() == null
                        ? null
                        : component.getDeadlineAt().atOffset(ZoneOffset.UTC),
                parseOfferSnapshot(component.getOfferSnapshot()),
                attemptsCount,
                lastError,
                component.getItems() == null
                        ? null
                        : component.getItems().stream()
                                .map(this::toComponentItemDto)
                                .toList()
        );
    }

    private ComponentItemDto toComponentItemDto(OrderComponent.ComponentItem item) {
        return new ComponentItemDto(
                item.id(),
                item.direction(),
                item.offerId(),
                item.passengers(),
                item.status() == null ? null : item.status().name(),
                item.price(),
                item.currency(),
                item.externalBookingId()
        );
    }

    private Object parseOfferSnapshot(String snapshot) {
        if (snapshot == null || snapshot.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readValue(snapshot, Object.class);
        } catch (JsonProcessingException e) {
            return snapshot;
        }
    }
}
