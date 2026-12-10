package ru.ttravel.contracts.order;

import jakarta.validation.constraints.NotBlank;

public record SelectComponentRequest(
        @NotBlank String offerId,
        Object offer
) {
}
