package ru.ttravel.contracts.booking;

import java.time.LocalDate;

public record PassengerDto(
        String firstName,
        String lastName,
        String middleName,
        LocalDate birthDate,
        String citizenship,
        String documentType,
        String documentNumber,
        LocalDate documentExpiry,
        PassengerGender gender,
        String comment
) {}