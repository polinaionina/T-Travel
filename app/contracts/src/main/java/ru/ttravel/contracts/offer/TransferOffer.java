package ru.ttravel.contracts.offer;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record TransferOffer(
        String transportType,
        Long cityId,
        String departureAddress,
        String destinationAddress,
        String fromPointId,
        String toPointId,
        LocalDate departureDate,
        OffsetDateTime departureDateTime,
        OffsetDateTime arrivalDateTime,
        Integer durationMinutes,
        Integer passengerCapacity,
        String luggage,
        String image,
        Double guestRating,
        Integer reviewCount
) {}