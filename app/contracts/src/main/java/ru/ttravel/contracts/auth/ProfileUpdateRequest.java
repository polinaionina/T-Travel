package ru.ttravel.contracts.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ProfileUpdateRequest(
        @NotBlank
        @Size(max = 255)
        String givenName,

        @NotBlank
        @Size(max = 255)
        String surname,

        @Past
        LocalDate birthDate,

        String gender,

        @Email
        @Size(max = 255)
        String contactEmail,

        @Size(max = 255)
        String phone
) {}
