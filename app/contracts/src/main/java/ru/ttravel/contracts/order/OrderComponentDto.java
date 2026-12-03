package ru.ttravel.contracts.order;

import ru.ttravel.contracts.offer.OfferType;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderComponentDto(
        UUID id,
        OfferType type,
        String status,
        BigDecimal price,
        String currency,
        String offerId,
        String externalBookingId,
        Object offer
) {}