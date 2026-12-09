package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.transfer.domain.TransferRoute;

public interface TransferRouteRepository extends JpaRepository<TransferRoute, Long> {
}
