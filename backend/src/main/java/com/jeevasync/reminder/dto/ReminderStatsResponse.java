package com.jeevasync.reminder.dto;

public record ReminderStatsResponse(
        long total,
        long pending,
        long upcoming,
        long overdue,
        long completed,
        long dismissed) {
}
