package ru.ttravel.contracts.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import java.util.List;

public record SelectComponentRequest(
        String offerId,
        Object offer,

        @Valid
        List<SelectComponentItemRequest> items
) {

    public SelectComponentRequest {
        if (offerId == null && (items == null || items.isEmpty())) {
            throw new jakarta.validation.ValidationException(
                    "Необходимо указать offerId или items"
            );
        }
    }

    public record SelectComponentItemRequest(
            @NotBlank String direction,
            @NotBlank String offerId,
            Integer passengers
    ) {
        public SelectComponentItemRequest {
            if (passengers == null || passengers < 1) {
                passengers = 1;
            }
        }
    }
}
