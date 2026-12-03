package ru.ttravel.contracts.booking;

import java.time.LocalDate;

public record PassengerDto(
        String firstName,
        String lastName,
        String middleName,
        LocalDate birthDate,
        String documentType,
        String documentNumber,
        PassengerGender gender,
        String comment
) {}