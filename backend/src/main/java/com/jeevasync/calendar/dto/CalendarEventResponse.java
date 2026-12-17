package com.jeevasync.calendar.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record CalendarEventResponse(
        Long id,
        String type,
        String title,
        String description,
        LocalDate date,
        LocalTime time,
        String status,
        String priority,
        boolean overdue) {
}
