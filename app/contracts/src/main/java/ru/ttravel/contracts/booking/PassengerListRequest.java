package ru.ttravel.contracts.booking;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;

import java.util.List;

public record PassengerListRequest(
        @Valid
        List<PassengerDto> passengers,

        @Valid
        Contacts contacts
) {
    public record Contacts(
            @Email
            String email,

            String phone
    ) {}
}