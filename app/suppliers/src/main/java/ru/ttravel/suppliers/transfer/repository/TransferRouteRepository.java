package ru.ttravel.suppliers.transfer.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.transfer.domain.TransferRoute;

import java.util.List;

public interface TransferRouteRepository extends JpaRepository<TransferRoute, Long> {

    List<TransferRoute> findByFromPointIgnoreCaseAndToPointIgnoreCase(
            String fromPoint,
            String toPoint
    );

    List<TransferRoute> findByCityId(Long cityId);
}
