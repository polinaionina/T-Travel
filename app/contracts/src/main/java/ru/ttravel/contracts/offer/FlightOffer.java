package ru.ttravel.contracts.offer;

import java.time.LocalDateTime;

public record FlightOffer(
        String departureAirport,
        String arrivalAirport,
        LocalDateTime departureDateTime,
        LocalDateTime arrivalDateTime,
        String airline,
        String flightNumber,
        String fare,
        String baggage,
        String handLuggage,
        String refundConditions
) {}