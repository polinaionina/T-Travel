package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NotificationDto(
        UUID id,
        UUID orderId,
        String type,
        String title,
        String message,
        boolean read,
        OffsetDateTime createdAt
) {}