package ru.ttravel.suppliers.hotel.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.hotel.domain.Booking;
import java.util.Optional;

public interface HotelBookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByRequestId(String requestId);
}
