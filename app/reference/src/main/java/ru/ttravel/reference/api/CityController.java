package ru.ttravel.reference.api;
import org.springframework.http.HttpStatus;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import ru.ttravel.contracts.reference.CityDto;
import ru.ttravel.reference.domain.City;
import ru.ttravel.reference.repository.CityRepository;

@RestController
@RequestMapping("/cities")
public class CityController {
    private final CityRepository cities;

    public CityController(CityRepository cities) {
        this.cities = cities;
    }

    @GetMapping
    public List<CityDto> all() {
        return cities.findAll().stream().map(this::toDto).toList();
    }

    @GetMapping("/{id}")
    public CityDto byId(@PathVariable Integer id) {
        return cities.findById(id).map(this::toDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private CityDto toDto(City c) {
        return new CityDto(c.getId(), c.getCode(), c.getName(),
                c.getCountryCode(), c.getTimezone(), c.getLat(), c.getLon());
    }
}