package ru.ttravel.contracts.offer;

import java.time.LocalDate;
import java.util.List;

public record HotelOffer(
        String name,
        String address,
        Double rating,
        Integer stars,
        String image,
        Double guestRating,
        Integer reviewCount,
        String roomType,
        Integer capacity,
        LocalDate checkIn,
        LocalDate checkOut,
        String mealPlan,
        List<String> amenities,
        String cancellationConditions
) {}