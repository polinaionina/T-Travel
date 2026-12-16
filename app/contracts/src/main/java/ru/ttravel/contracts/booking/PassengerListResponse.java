package ru.ttravel.contracts.booking;

import java.util.List;

public record PassengerListResponse(
        List<PassengerDto> passengers,
        Contacts contacts
) {
    public record Contacts(
            String email,
            String phone
    ) {}
}
