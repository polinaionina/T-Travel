package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.ttravel.suppliers.transfer.domain.TransferAvailability;
import java.time.LocalDate;


public interface TransferAvailabilityRepository extends JpaRepository<TransferAvailability, Long> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update TransferAvailability a set a.vehiclesAvailable = a.vehiclesAvailable - 1 " +
           "where a.fare.id = :fareId and a.date = :date and a.vehiclesAvailable > 0")
    int takeVehicle(@Param("fareId") Long fareId, @Param("date") LocalDate date);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update TransferAvailability a set a.vehiclesAvailable = a.vehiclesAvailable + 1 " +
           "where a.fare.id = :fareId and a.date = :date")
    int releaseVehicle(@Param("fareId") Long fareId, @Param("date") LocalDate date);
}