package ru.ttravel.contracts.auth;

public record UserDto(
        Long id,
        String email,
        String name,
        String phone
) {}