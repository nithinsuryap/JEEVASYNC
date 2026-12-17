package com.jeevasync.calendar.service;

import java.time.Instant;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.calendar.dto.CalendarEventResponse;
import com.jeevasync.exception.ApiException;
import com.jeevasync.reminder.entity.Reminder;
import com.jeevasync.reminder.repository.ReminderRepository;
import com.jeevasync.task.entity.Task;
import com.jeevasync.task.repository.TaskRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class CalendarService {

    private static final long MAX_RANGE_DAYS = 366;

    private final ReminderRepository reminderRepository;
    private final TaskRepository taskRepository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public CalendarService(
            ReminderRepository reminderRepository,
            TaskRepository taskRepository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.reminderRepository = reminderRepository;
        this.taskRepository = taskRepository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CalendarEventResponse> events(Long userId, LocalDate start, LocalDate end) {
        if (start.isAfter(end) || ChronoUnit.DAYS.between(start, end) >= MAX_RANGE_DAYS) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_DATE_RANGE",
                    "Calendar date range must be ordered and no longer than 366 days.");
        }
        ZoneId zone = profileRepository.findByUser_Id(userId)
                .map(UserProfile::getTimezone)
                .map(ZoneId::of)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Profile not found."));
        Instant from = start.atStartOfDay(zone).toInstant();
        Instant until = end.plusDays(1).atStartOfDay(zone).toInstant();

        List<CalendarEventResponse> events = new ArrayList<>();
        for (Reminder reminder : reminderRepository
                .findAllByUserIdAndReminderDateTimeGreaterThanEqualAndReminderDateTimeLessThanOrderByReminderDateTimeAsc(
                        userId, from, until)) {
            var localDateTime = reminder.getReminderDateTime().atZone(zone);
            events.add(new CalendarEventResponse(
                    reminder.getId(),
                    "REMINDER",
                    reminder.getTitle(),
                    reminder.getDescription(),
                    localDateTime.toLocalDate(),
                    localDateTime.toLocalTime(),
                    reminder.getStatus().name(),
                    reminder.getPriority().name(),
                    reminder.getStatus() == com.jeevasync.reminder.entity.ReminderStatus.PENDING
                            && reminder.getReminderDateTime().isBefore(clock.instant())));
        }
        for (Task task : taskRepository.findAllByUserIdAndDueDateBetweenOrderByDueDateAsc(userId, start, end)) {
            events.add(new CalendarEventResponse(
                    task.getId(),
                    "TASK",
                    task.getTitle(),
                    task.getDescription(),
                    task.getDueDate(),
                    null,
                    task.getStatus().name(),
                    task.getPriority().name(),
                    task.getStatus() != com.jeevasync.task.entity.TaskStatus.COMPLETED
                            && task.getDueDate().isBefore(LocalDate.now(clock.withZone(zone)))));
        }
        events.sort(Comparator.comparing(CalendarEventResponse::date)
                .thenComparing(event -> event.time() == null ? LocalTime.MIN : event.time())
                .thenComparing(CalendarEventResponse::type));
        return List.copyOf(events);
    }
}
