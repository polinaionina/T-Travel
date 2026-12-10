package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.transfer.domain.TransferFare;
import ru.ttravel.suppliers.transfer.domain.TransferRoute;

import java.util.List;

public interface TransferFareRepository extends JpaRepository<TransferFare, Long> {

    List<TransferFare> findByRouteIn(List<TransferRoute> routes);
}
