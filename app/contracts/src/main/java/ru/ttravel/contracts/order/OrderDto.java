package ru.ttravel.contracts.order;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record OrderDto(
        Long id,
        Long userId,
        String status,
        Long totalPrice,
        String currency,
        String failureReason,
        String actionRequiredFor,
        Long actionRequiredComponentId,
        String title,
        String destination,
        LocalDate dateFrom,
        LocalDate dateTo,
        OffsetDateTime holdUntil,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        List<OrderComponentDto> components
) {}