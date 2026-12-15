package ru.ttravel.suppliers.insurance.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceActivityType;
import java.util.Optional;

public interface InsuranceActivityTypeRepository extends JpaRepository<InsuranceActivityType, Long> {
    Optional<InsuranceActivityType> findByCode(String code);
}
