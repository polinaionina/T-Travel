package ru.ttravel.suppliers.insurance.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceOption;
import java.util.Collection;
import java.util.List;

public interface InsuranceOptionRepository extends JpaRepository<InsuranceOption, Long> {
    List<InsuranceOption> findByCodeIn(Collection<String> codes);
}
