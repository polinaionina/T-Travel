package ru.ttravel.contracts.auth;

import java.time.LocalDate;

public record UserDto(
        Long id,
        String email,
        String contactEmail,
        String name,
        String givenName,
        String surname,
        LocalDate birthDate,
        String gender,
        String phone
) {}