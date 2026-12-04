package ru.ttravel.orchestrator.api.mapper;

import org.springframework.stereotype.Component;
import ru.ttravel.contracts.offer.OfferType;
import ru.ttravel.contracts.order.OrderComponentDto;
import ru.ttravel.contracts.order.OrderDto;
import ru.ttravel.orchestrator.domain.data.OrderComponent;
import ru.ttravel.orchestrator.domain.data.TripOrder;

import java.time.ZoneOffset;

@Component
public class OrderMapper {

    public OrderDto toDto(TripOrder order) {
        return new OrderDto(
                order.getId(),
                order.getUserId(),
                order.getStatus().name(),
                order.getTotalPrice(),
                order.getCurrency(),
                order.getFailureReason(),
                order.getCreatedAt().atOffset(ZoneOffset.UTC),
                order.getUpdatedAt().atOffset(ZoneOffset.UTC),
                order.getComponents().stream()
                        .map(this::toComponentDto)
                        .toList()
        );
    }

    public OrderComponentDto toComponentDto(OrderComponent component) {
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
                component.getOfferSnapshot(),
                null,
                null
        );
    }
}
