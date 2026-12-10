package ru.ttravel.suppliers.airline.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import ru.ttravel.suppliers.airline.domain.FlightFare;

import java.time.OffsetDateTime;
import java.util.List;

public interface FlightFareRepository extends JpaRepository<FlightFare, Long> {

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update FlightFare f set f.seatsAvailable = f.seatsAvailable - :count "
            + "where f.id = :id and f.seatsAvailable >= :count")
    int takeSeats(@Param("id") Long id, @Param("count") int count);

    
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update FlightFare f set f.seatsAvailable = f.seatsAvailable + :count "
            + "where f.id = :id")
    int releaseSeats(@Param("id") Long id, @Param("count") int count);

    @Query("""
            select f from FlightFare f
            join fetch f.flight fl
            join fetch fl.departureAirport
            join fetch fl.arrivalAirport
            join fetch fl.aircraft
            where fl.departureAirport.code = :fromCode
              and fl.arrivalAirport.code = :toCode
              and fl.scheduledDeparture >= :from
              and fl.scheduledDeparture < :to
              and fl.status = 'SCHEDULED'
              and f.seatsAvailable > 0
            order by fl.scheduledDeparture, f.price
            """)
    List<FlightFare> searchAvailable(
            @Param("fromCode") String fromCode,
            @Param("toCode") String toCode,
            @Param("from") OffsetDateTime from,
            @Param("to") OffsetDateTime to
    );
}