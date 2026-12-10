package ru.ttravel.orchestrator.config.security;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

/**
 * Доступ к идентификатору текущего аутентифицированного пользователя.
 * <p>
 * Идентификатор берётся из {@link SecurityContextHolder}, а не из тела запроса
 * или query-параметров, чтобы исключить доступ к чужим ресурсам (IDOR).
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    /**
     * Возвращает идентификатор пользователя из контекста безопасности.
     *
     * @return идентификатор пользователя
     * @throws ResponseStatusException если запрос не аутентифицирован
     */
    public static Long id() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof Long userId)) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Требуется аутентификация"
            );
        }

        return userId;
    }
}
