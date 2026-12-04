package ru.ttravel.auth.repository;

import ru.ttravel.auth.domain.UserCredential;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserCredentialRepository
        extends JpaRepository<UserCredential, Long> {

    Optional<UserCredential> findByUserEmailIgnoreCase(String email);
}