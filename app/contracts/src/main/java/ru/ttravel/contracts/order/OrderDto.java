package ru.ttravel.contracts.order;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record OrderDto(
        UUID id,
        UUID userId,
        String status,
        BigDecimal totalPrice,
        String currency,
        String failureReason,
        String requiredAction,
        OffsetDateTime holdUntil,
        List<OrderComponentDto> components
) {}