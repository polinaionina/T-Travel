package ru.ttravel.contracts.order;

import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record CreateOrderRequest(
        @Positive
        Long userId,

        String title,

        String destination,

        LocalDate dateFrom,

        LocalDate dateTo
) {
}
