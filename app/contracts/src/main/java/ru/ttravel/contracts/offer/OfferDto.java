package ru.ttravel.contracts.offer;

import java.math.BigDecimal;

public record OfferDto<T>(
        OfferType type,
        Long offerId,
        BigDecimal price,
        String currency,
        T offer
) {}