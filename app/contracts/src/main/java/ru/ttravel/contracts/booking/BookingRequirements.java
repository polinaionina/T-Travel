package ru.ttravel.contracts.booking;

import java.util.List;
import java.util.Map;

public record BookingRequirements(
        Integer passengerCount,
        List<String> requiredDocuments,
        Map<String, String> additionalData
) {}