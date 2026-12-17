package com.jeevasync.reminder.dto;

import java.time.Instant;
import java.time.LocalDateTime;

import com.jeevasync.reminder.entity.ReminderPriority;
import com.jeevasync.reminder.entity.ReminderStatus;

public record ReminderResponse(
        Long id,
        String title,
        String description,
        LocalDateTime reminderDateTime,
        ReminderStatus status,
        ReminderPriority priority,
        boolean overdue,
        Instant createdAt,
        Instant updatedAt) {
}
