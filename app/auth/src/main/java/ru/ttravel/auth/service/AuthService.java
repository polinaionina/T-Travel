package ru.ttravel.auth.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import ru.ttravel.auth.domain.User;
import ru.ttravel.auth.domain.UserCredential;
import ru.ttravel.auth.repository.UserCredentialRepository;
import ru.ttravel.auth.repository.UserRepository;

import ru.ttravel.contracts.auth.*;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserCredentialRepository credentialRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthService(
            UserRepository userRepository,
            UserCredentialRepository credentialRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            RefreshTokenService refreshTokenService
    ) {
        this.userRepository = userRepository;
        this.credentialRepository = credentialRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Пользователь с таким email уже зарегистрирован"
            );
        }

        User user;
        try {
            user = userRepository.save(
                    new User(email, request.phone(), request.name())
            );
        } catch (DataIntegrityViolationException e) {
            // гонка: параллельный запрос успел создать пользователя с этим email
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Пользователь с таким email уже зарегистрирован"
            );
        }

        String passwordHash = passwordEncoder.encode(request.password());

        credentialRepository.save(
                new UserCredential(user, passwordHash)
        );

        AuthResponse tokens = issueTokens(user.getId());

        return new RegisterResponse(toDto(user), tokens);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());

        UserCredential credential = credentialRepository
                .findByUserEmailIgnoreCase(email)
                .orElseThrow(() -> unauthorized());

        if (!passwordEncoder.matches(
                request.password(),
                credential.getPasswordHash()
        )) {
            throw unauthorized();
        }

        return issueTokens(credential.getUserId());
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        Long userId;

        try {
            userId = refreshTokenService.validateAndRotate(
                    request.refreshToken()
            );
        } catch (IllegalArgumentException e) {
            throw unauthorized();
        }

        return issueTokens(userId);
    }

    @Transactional
    public void logout(LogoutRequest request) {
        refreshTokenService.revoke(request.refreshToken());
    }

    private AuthResponse issueTokens(Long userId) {
        String accessToken = jwtService.generateAccessToken(userId);
        String refreshToken = refreshTokenService.create(userId);

        return new AuthResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtService.getExpirationSeconds()
        );
    }

    private UserDto toDto(User user) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPhone()
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Неверный email или пароль либо недействительный токен"
        );
    }
}