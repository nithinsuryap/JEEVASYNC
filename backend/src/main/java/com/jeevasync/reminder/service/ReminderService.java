package com.jeevasync.reminder.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.zone.ZoneRules;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.reminder.dto.ReminderRequest;
import com.jeevasync.reminder.dto.ReminderResponse;
import com.jeevasync.reminder.dto.ReminderStatsResponse;
import com.jeevasync.reminder.entity.Reminder;
import com.jeevasync.reminder.entity.ReminderStatus;
import com.jeevasync.reminder.repository.ReminderRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class ReminderService {

    private final ReminderRepository repository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public ReminderService(
            ReminderRepository repository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.repository = repository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional
    public ReminderResponse create(Long userId, ReminderRequest request) {
        ZoneId zone = zoneFor(userId);
        Reminder reminder = new Reminder();
        reminder.setUserId(userId);
        apply(reminder, request, zone);
        return toResponse(repository.save(reminder), zone);
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> list(Long userId, ReminderStatus status, String search) {
        validateSearch(search);
        ZoneId zone = zoneFor(userId);
        String query = search == null || search.isBlank() ? null : search.trim();
        return repository.findReminders(userId, status, query).stream()
                .map(reminder -> toResponse(reminder, zone))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> upcoming(Long userId) {
        ZoneId zone = zoneFor(userId);
        return repository
                .findAllByUserIdAndStatusAndReminderDateTimeGreaterThanEqualOrderByReminderDateTimeAsc(
                        userId, ReminderStatus.PENDING, clock.instant())
                .stream()
                .map(reminder -> toResponse(reminder, zone))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ReminderResponse> overdue(Long userId) {
        ZoneId zone = zoneFor(userId);
        return repository
                .findAllByUserIdAndStatusAndReminderDateTimeLessThanOrderByReminderDateTimeAsc(
                        userId, ReminderStatus.PENDING, clock.instant())
                .stream()
                .map(reminder -> toResponse(reminder, zone))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReminderResponse get(Long userId, Long reminderId) {
        return toResponse(findOwned(userId, reminderId), zoneFor(userId));
    }

    @Transactional
    public ReminderResponse update(Long userId, Long reminderId, ReminderRequest request) {
        ZoneId zone = zoneFor(userId);
        Reminder reminder = findOwned(userId, reminderId);
        apply(reminder, request, zone);
        return toResponse(repository.save(reminder), zone);
    }

    @Transactional
    public void delete(Long userId, Long reminderId) {
        repository.delete(findOwned(userId, reminderId));
    }

    @Transactional
    public ReminderResponse complete(Long userId, Long reminderId) {
        return changeStatus(userId, reminderId, ReminderStatus.COMPLETED);
    }

    @Transactional
    public ReminderResponse dismiss(Long userId, Long reminderId) {
        return changeStatus(userId, reminderId, ReminderStatus.DISMISSED);
    }

    @Transactional(readOnly = true)
    public ReminderStatsResponse stats(Long userId) {
        Instant now = clock.instant();
        long pending = repository.countByUserIdAndStatus(userId, ReminderStatus.PENDING);
        long upcoming = repository.countByUserIdAndStatusAndReminderDateTimeGreaterThanEqual(
                userId, ReminderStatus.PENDING, now);
        long overdue = repository.countByUserIdAndStatusAndReminderDateTimeLessThan(
                userId, ReminderStatus.PENDING, now);
        return new ReminderStatsResponse(
                repository.countByUserId(userId),
                pending,
                upcoming,
                overdue,
                repository.countByUserIdAndStatus(userId, ReminderStatus.COMPLETED),
                repository.countByUserIdAndStatus(userId, ReminderStatus.DISMISSED));
    }

    @Transactional(readOnly = true)
    public long upcomingCount(Long userId) {
        return repository.countByUserIdAndStatusAndReminderDateTimeGreaterThanEqual(
                userId, ReminderStatus.PENDING, clock.instant());
    }

    ZoneId zoneFor(Long userId) {
        return profileRepository.findByUser_Id(userId)
                .map(UserProfile::getTimezone)
                .map(ZoneId::of)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Profile not found."));
    }

    private ReminderResponse changeStatus(Long userId, Long reminderId, ReminderStatus status) {
        Reminder reminder = findOwned(userId, reminderId);
        reminder.setStatus(status);
        return toResponse(repository.save(reminder), zoneFor(userId));
    }

    private Reminder findOwned(Long userId, Long reminderId) {
        return repository.findByIdAndUserId(reminderId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "REMINDER_NOT_FOUND", "Reminder not found."));
    }

    private static void apply(Reminder reminder, ReminderRequest request, ZoneId zone) {
        LocalDateTime localDateTime = request.reminderDateTime();
        ZoneRules rules = zone.getRules();
        if (rules.getValidOffsets(localDateTime).isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "INVALID_REMINDER_TIME",
                    "The selected local time does not exist in your timezone.");
        }
        reminder.setTitle(request.title().trim());
        reminder.setDescription(request.description());
        reminder.setReminderDateTime(localDateTime.atZone(zone).toInstant());
        reminder.setPriority(request.priority());
    }

    private ReminderResponse toResponse(Reminder reminder, ZoneId zone) {
        return new ReminderResponse(
                reminder.getId(),
                reminder.getTitle(),
                reminder.getDescription(),
                LocalDateTime.ofInstant(reminder.getReminderDateTime(), zone),
                reminder.getStatus(),
                reminder.getPriority(),
                reminder.getStatus() == ReminderStatus.PENDING
                        && reminder.getReminderDateTime().isBefore(clock.instant()),
                reminder.getCreatedAt(),
                reminder.getUpdatedAt());
    }

    private static void validateSearch(String search) {
        if (search != null && search.length() > 150) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Search must be 150 characters or fewer.");
        }
    }
}
