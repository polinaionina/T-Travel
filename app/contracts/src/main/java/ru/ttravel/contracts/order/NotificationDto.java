package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;

public record NotificationDto(
        Long id,
        Long userId,
        Long orderId,
        Long eventId,
        String message,
        String status,
        OffsetDateTime createdAt,
        OffsetDateTime readAt
) {}