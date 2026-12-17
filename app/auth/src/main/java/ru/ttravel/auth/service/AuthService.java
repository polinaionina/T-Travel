package ru.ttravel.auth.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import ru.ttravel.auth.domain.User;
import ru.ttravel.auth.domain.User.Gender;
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

    @Transactional(readOnly = true)
    public UserDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> unauthorized());
        migrateLegacyName(user);
        return toDto(user);
    }

    @Transactional
    public UserDto updateProfile(Long userId, ProfileUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> unauthorized());

        migrateLegacyName(user);

        if (request.givenName() != null) {
            user.setGivenName(request.givenName());
        }
        if (request.surname() != null) {
            user.setSurname(request.surname());
        }

        if (request.birthDate() != null) {
            user.setBirthDate(request.birthDate());
        }
        if (request.gender() != null) {
            user.setGender(parseGender(request.gender()));
        }
        if (request.contactEmail() != null) {
            user.setContactEmail(request.contactEmail());
        }
        if (request.phone() != null) {
            user.setPhone(request.phone());
        }

        return toDto(userRepository.save(user));
    }

    private Gender parseGender(String value) {
        if (value == null) {
            return null;
        }
        return switch (value.toLowerCase(Locale.ROOT)) {
            case "female" -> Gender.FEMALE;
            case "male" -> Gender.MALE;
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Неверное значение пола: " + value
            );
        };
    }

    /**
     * Для старых аккаунтов разбивает сохранённое имя на фамилию и имя.
     */
    private void migrateLegacyName(User user) {
        if (user.getGivenName() != null || user.getSurname() != null) {
            return;
        }
        String name = user.getName();
        if (name == null || name.isBlank()) {
            return;
        }
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) {
            user.setGivenName(parts[0]);
        } else {
            user.setSurname(parts[0]);
            user.setGivenName(parts[1]);
        }
    }

    private UserDto toDto(User user) {
        return new UserDto(
                user.getId(),
                user.getEmail(),
                user.getContactEmail(),
                user.getName(),
                user.getGivenName(),
                user.getSurname(),
                user.getBirthDate(),
                user.getGender() != null ? user.getGender().name().toLowerCase(Locale.ROOT) : null,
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