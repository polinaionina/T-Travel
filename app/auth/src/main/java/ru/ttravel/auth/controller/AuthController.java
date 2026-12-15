package ru.ttravel.auth.controller;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.auth.config.CurrentUser;
import ru.ttravel.auth.service.AuthService;
import ru.ttravel.auth.service.JwtService;
import ru.ttravel.contracts.auth.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;

    public AuthController(AuthService authService, JwtService jwtService) {
        this.authService = authService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(
            @Valid @RequestBody RegisterRequest request
    ) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(
            @Valid @RequestBody LoginRequest request
    ) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(
            @Valid @RequestBody RefreshRequest request
    ) {
        return authService.refresh(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            @Valid @RequestBody LogoutRequest request
    ) {
        authService.logout(request);
    }

    @GetMapping("/profile")
    public UserDto getProfile(
            @RequestHeader("Authorization") String authorization
    ) {
        Long userId = CurrentUser.id(authorization, jwtService);
        return authService.getProfile(userId);
    }

    @PatchMapping("/profile")
    public UserDto updateProfile(
            @RequestHeader("Authorization") String authorization,
            @Valid @RequestBody ProfileUpdateRequest request
    ) {
        Long userId = CurrentUser.id(authorization, jwtService);
        return authService.updateProfile(userId, request);
    }
}