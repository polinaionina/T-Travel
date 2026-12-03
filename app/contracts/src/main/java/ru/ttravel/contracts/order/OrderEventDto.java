package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;
import java.util.UUID;

public record OrderEventDto(
        UUID id,
        String eventType,
        String description,
        OffsetDateTime createdAt
) {}