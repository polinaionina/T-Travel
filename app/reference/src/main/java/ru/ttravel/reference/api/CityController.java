package ru.ttravel.reference.api;
import org.springframework.http.HttpStatus;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import ru.ttravel.contracts.reference.CityDto;
import ru.ttravel.contracts.reference.CityDto.AirportDto;
import ru.ttravel.reference.domain.City;
import ru.ttravel.reference.repository.AirportRepository;
import ru.ttravel.reference.repository.CityRepository;

import java.util.List;

@RestController
@RequestMapping("/cities")
public class CityController {
    private final CityRepository cities;
    private final AirportRepository airports;

    public CityController(CityRepository cities, AirportRepository airports) {
        this.cities = cities;
        this.airports = airports;
    }

    @GetMapping
    public List<CityDto> all() {
        return cities.findAll().stream().map(this::toDto).toList();
    }

    @GetMapping("/{id}")
    public CityDto byId(@PathVariable Long id) {
        return cities.findById(id).map(this::toDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private CityDto toDto(City c) {
        List<AirportDto> airportDtos = airports.findByCityId(c.getId()).stream()
                .map(a -> new AirportDto(a.getCode(), a.getName()))
                .toList();

        return new CityDto(c.getId(), c.getCode(), c.getName(),
                c.getCountryCode(), c.getTimezone(), c.getLat(), c.getLon(),
                airportDtos);
    }
}