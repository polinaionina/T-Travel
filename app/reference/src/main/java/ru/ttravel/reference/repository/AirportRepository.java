package ru.ttravel.reference.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.reference.domain.Airport;

import java.util.List;

public interface AirportRepository extends JpaRepository<Airport, String> {
    List<Airport> findByCityId(Long cityId);
}
