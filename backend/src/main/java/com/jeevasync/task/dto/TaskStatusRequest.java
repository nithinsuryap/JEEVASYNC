package com.jeevasync.task.dto;

import com.jeevasync.task.entity.TaskStatus;

import jakarta.validation.constraints.NotNull;

public record TaskStatusRequest(@NotNull TaskStatus status) {
}
