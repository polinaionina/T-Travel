package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;

public record OrderEventDto(
        Long id,
        Long orderId,
        Long componentId,
        String eventType,
        String fromStatus,
        String toStatus,
        String reason,
        Object payload,
        OffsetDateTime createdAt
) {}