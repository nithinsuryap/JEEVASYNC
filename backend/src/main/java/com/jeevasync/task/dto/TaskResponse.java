package com.jeevasync.task.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.jeevasync.task.entity.TaskPriority;
import com.jeevasync.task.entity.TaskStatus;

public record TaskResponse(
        Long id,
        String title,
        String description,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        boolean overdue,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}
