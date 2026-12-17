package com.jeevasync.task.dto;

import java.time.LocalDate;

import com.jeevasync.task.entity.TaskPriority;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;

public record TaskRequest(
        @NotBlank @Size(max = 150) String title,
        @Size(max = 5000) String description,
        @NotNull TaskPriority priority,
        LocalDate dueDate) {
}
