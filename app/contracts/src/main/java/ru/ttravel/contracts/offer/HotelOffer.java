package ru.ttravel.contracts.offer;

import java.time.LocalDate;
import java.util.List;

public record HotelOffer(
        String name,
        String address,
        Double rating,
        String roomType,
        Integer capacity,
        LocalDate checkIn,
        LocalDate checkOut,
        String mealPlan,
        List<String> amenities,
        String cancellationConditions
) {}