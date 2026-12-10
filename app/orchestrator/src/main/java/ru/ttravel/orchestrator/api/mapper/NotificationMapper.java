package ru.ttravel.orchestrator.api.mapper;

import org.springframework.stereotype.Component;

import ru.ttravel.contracts.order.NotificationDto;
import ru.ttravel.orchestrator.domain.data.Notification;

import java.time.ZoneOffset;
import java.util.List;

@Component
public class NotificationMapper {

    public NotificationDto toDto(Notification notification) {
        return new NotificationDto(
                notification.getId(),
                notification.getUserId(),
                notification.getOrderId(),
                notification.getEventId(),
                notification.getMessage(),
                notification.getStatus().name(),
                notification.getCreatedAt().atOffset(ZoneOffset.UTC),
                notification.getReadAt() == null
                        ? null
                        : notification.getReadAt().atOffset(ZoneOffset.UTC)
        );
    }

    public List<NotificationDto> toDtos(List<Notification> notifications) {
        return notifications.stream()
                .map(this::toDto)
                .toList();
    }
}
