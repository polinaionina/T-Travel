package ru.ttravel.contracts.offer;

import java.time.LocalDateTime;

public record TransferOffer(
        String transportType,
        String departureAddress,
        String destinationAddress,
        LocalDateTime departureDateTime,
        Integer passengerCapacity,
        String luggage
) {}