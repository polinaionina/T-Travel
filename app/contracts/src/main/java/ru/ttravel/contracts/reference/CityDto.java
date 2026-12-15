package ru.ttravel.contracts.reference;

import java.util.List;

public record CityDto(Long id, String code, String name,
                      String countryCode, String timezone,
                      Double lat, Double lon,
                      List<AirportDto> airports) {

    public record AirportDto(
            String code,
            String name
    ) {}
}