package ru.ttravel.contracts.order;

import java.time.OffsetDateTime;

public record ComponentAttemptDto(
        Long id,
        Long componentId,
        String operation,
        String requestId,
        String result,
        String error,
        OffsetDateTime startedAt,
        OffsetDateTime finishedAt
) {}