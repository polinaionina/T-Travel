package ru.ttravel.auth.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.ttravel.auth.domain.RefreshToken;
import ru.ttravel.auth.repository.RefreshTokenRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenService {

    private final RefreshTokenRepository repository;
    private final long expiration;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(
            RefreshTokenRepository repository,
            @Value("${auth.jwt.refresh-token-expiration}") long expiration
    ) {
        this.repository = repository;
        this.expiration = expiration;
    }

    @Transactional
    public String create(Long userId) {
        byte[] bytes = new byte[64];
        secureRandom.nextBytes(bytes);

        String rawToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        RefreshToken token = new RefreshToken(
                userId,
                hash(rawToken),
                Instant.now().plusMillis(expiration)
        );

        repository.save(token);

        return rawToken;
    }

    @Transactional
    public Long validateAndRotate(String rawToken) {
        RefreshToken oldToken = repository.findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new IllegalArgumentException(
                        "Недействительный refresh-токен"
                ));

        if (!oldToken.isActive()) {
            throw new IllegalArgumentException(
                    "Refresh-токен истёк или отозван"
            );
        }

        oldToken.revoke();
        return oldToken.getUserId();
    }

    @Transactional
    public void revoke(String rawToken) {
        repository.findByTokenHash(hash(rawToken))
                .ifPresent(RefreshToken::revoke);
    }

    private String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] result = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8)
            );
            return HexFormat.of().formatHex(result);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 недоступен", e);
        }
    }
}