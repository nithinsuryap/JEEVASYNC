package com.jeevasync.reminder.dto;

import java.time.LocalDateTime;

import com.jeevasync.reminder.entity.ReminderPriority;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReminderRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 5000) String description,
        @NotNull LocalDateTime reminderDateTime,
        @NotNull ReminderPriority priority) {
}
