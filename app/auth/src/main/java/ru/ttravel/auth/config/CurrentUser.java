package ru.ttravel.auth.config;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import ru.ttravel.auth.service.JwtService;

public final class CurrentUser {

    private CurrentUser() {
    }

    public static Long id(String authorizationHeader, JwtService jwtService) {
        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Требуется аутентификация"
            );
        }

        String token = authorizationHeader.substring(7);
        if (!jwtService.validateToken(token)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Недействительный токен"
            );
        }

        return jwtService.extractUserId(token);
    }
}
