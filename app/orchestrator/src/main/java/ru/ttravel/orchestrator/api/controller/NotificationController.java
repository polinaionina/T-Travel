package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.constraints.Positive;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.contracts.order.NotificationDto;
import ru.ttravel.orchestrator.api.mapper.NotificationMapper;
import ru.ttravel.orchestrator.config.security.CurrentUser;
import ru.ttravel.orchestrator.domain.exceptions.NotificationNotFoundException;
import ru.ttravel.orchestrator.notification.NotificationService;

import java.util.List;

@RestController
@RequestMapping("/notifications")
@Validated
public class NotificationController {

    private final NotificationService notificationService;
    private final NotificationMapper notificationMapper;

    public NotificationController(
            NotificationService notificationService,
            NotificationMapper notificationMapper
    ) {
        this.notificationService = notificationService;
        this.notificationMapper = notificationMapper;
    }

    /**
     * Получить уведомления текущего пользователя (из JWT).
     */
    @GetMapping
    public List<NotificationDto> getNotifications(
            @RequestParam(required = false, defaultValue = "false") boolean unread
    ) {
        Long userId = CurrentUser.id();

        List<ru.ttravel.orchestrator.domain.data.Notification> notifications = unread
                ? notificationService.getUnreadNotifications(userId)
                : notificationService.getAllNotifications(userId);

        return notificationMapper.toDtos(notifications);
    }

    /**
     * Отметить уведомление прочитанным. Владелец определяется из JWT.
     */
    @PostMapping("/{notificationId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable @Positive Long notificationId
    ) throws NotificationNotFoundException {
        notificationService.markAsRead(notificationId, CurrentUser.id());

        return ResponseEntity.noContent().build();
    }
}
