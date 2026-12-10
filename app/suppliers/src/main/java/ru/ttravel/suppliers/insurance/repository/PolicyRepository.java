package ru.ttravel.suppliers.insurance.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ru.ttravel.suppliers.insurance.domain.Policy;

import java.util.Optional;

public interface PolicyRepository extends JpaRepository<Policy, Long> {
    Optional<Policy> findByRequestId(String requestId);
}
