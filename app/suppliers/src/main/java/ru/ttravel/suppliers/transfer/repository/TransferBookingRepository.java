package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.transfer.domain.Booking;
import java.util.Optional;

public interface TransferBookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByRequestId(String requestId);
}
