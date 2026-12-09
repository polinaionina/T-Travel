package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.transfer.domain.TransferFare;

public interface TransferFareRepository extends JpaRepository<TransferFare, Long> {
}
