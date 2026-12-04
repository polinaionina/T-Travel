package ru.ttravel.contracts.booking;

import java.util.List;

public record PassengerListRequest(
        List<PassengerDto> passengers
) {}