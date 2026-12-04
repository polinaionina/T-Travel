package ru.ttravel.contracts.order;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateOrderRequest(
        @NotNull
        @Positive
        Long userId
) {
    public record ComponentRequest(
            @NotNull @Positive Long offerId
    ) {}
}
