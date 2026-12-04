package ru.ttravel.contracts.offer;

import java.util.List;

public record OfferResponse(
        List<OfferDto<?>> availableOffers
) {}