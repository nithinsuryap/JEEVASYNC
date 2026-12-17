package com.jeevasync.notification.dto;

import java.time.Instant;

import com.jeevasync.notification.entity.Notification;

public record NotificationResponse(
        Long id,
        String type,
        String title,
        String message,
        Instant createdAt,
        Instant readAt,
        Long reminderId) {

    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getNotificationType(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getCreatedAt(),
                notification.getReadAt(),
                notification.getReminderId());
    }
}
