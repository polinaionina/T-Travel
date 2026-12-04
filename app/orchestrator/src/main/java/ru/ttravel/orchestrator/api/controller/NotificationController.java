package ru.ttravel.orchestrator.api.controller;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import ru.ttravel.orchestrator.domain.data.Notification;
import ru.ttravel.orchestrator.notification.NotificationService;

import java.util.List;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    /**
     * Получить уведомления пользователя.
     */
    @GetMapping
    public List<Notification> getNotifications(
            @RequestParam @NotNull @Positive Long userId,
            @RequestParam(required = false, defaultValue = "false") boolean unread
    ) {
        return unread
                ? notificationService.getUnreadNotifications(userId)
                : notificationService.getAllNotifications(userId);
    }

    /**
     * Отметить уведомление прочитанным.
     */
    @PostMapping("/{notificationId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable @Positive Long notificationId
    ) throws Exception {
        notificationService.markAsRead(notificationId);

        return ResponseEntity.noContent().build();
    }
}