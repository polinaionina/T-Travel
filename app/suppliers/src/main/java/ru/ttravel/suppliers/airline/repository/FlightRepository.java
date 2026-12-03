package ru.ttravel.suppliers.airline.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.airline.domain.Flight;
public interface FlightRepository extends JpaRepository<Flight, Long> {}