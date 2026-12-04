package ru.ttravel.contracts.auth;

public record RegisterResponse(
        UserDto user,
        AuthResponse tokens
) {}