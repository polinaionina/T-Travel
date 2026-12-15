package ru.ttravel.contracts.order;

public record ComponentItemDto(
        Long id,
        String direction,
        String offerId,
        Integer passengers,
        String status,
        Long price,
        String currency,
        String externalBookingId
) {}
