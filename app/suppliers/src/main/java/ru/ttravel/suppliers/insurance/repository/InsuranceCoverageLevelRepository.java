package ru.ttravel.suppliers.insurance.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.insurance.domain.InsuranceCoverageLevel;
import java.util.Optional;
import java.util.List;

public interface InsuranceCoverageLevelRepository extends JpaRepository<InsuranceCoverageLevel, Long> {
    Optional<InsuranceCoverageLevel> findByProgramIdAndAmount(Long programId, Long amount);
    List<InsuranceCoverageLevel> findByProgramIdOrderByAmount(Long programId);
}
