package ru.ttravel.contracts.order;

import ru.ttravel.contracts.offer.OfferType;

import java.time.OffsetDateTime;
import java.util.List;

public record OrderComponentDto(
        Long id,
        OfferType type,
        Integer stepNo,
        String status,
        Long price,
        String currency,
        String offerId,
        String externalBookingId,
        OffsetDateTime deadlineAt,
        Object offer,
        Integer attemptsCount,
        String lastError,
        List<ComponentItemDto> items
) {}