package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ComponentAttemptDto(
        UUID id,
        UUID componentId,
        Integer attemptNumber,
        String operation,
        String status,
        String errorMessage,
        OffsetDateTime createdAt
) {}