package com.jeevasync.reminder.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.reminder.entity.Reminder;
import com.jeevasync.reminder.entity.ReminderStatus;

public interface ReminderRepository extends JpaRepository<Reminder, Long> {

    @Query("""
            SELECT r FROM Reminder r
            WHERE r.userId = :userId
              AND (LOWER(r.title) LIKE :pattern ESCAPE '!'
                   OR LOWER(COALESCE(r.description, '')) LIKE :pattern ESCAPE '!')
            ORDER BY r.reminderDateTime ASC
            """)
    List<Reminder> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    @Query("""
            SELECT r FROM Reminder r
            WHERE r.userId = :userId
              AND (:status IS NULL OR r.status = :status)
              AND (:search IS NULL OR LOWER(r.title) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY r.reminderDateTime ASC
            """)
    List<Reminder> findReminders(
            @Param("userId") Long userId,
            @Param("status") ReminderStatus status,
            @Param("search") String search);

    List<Reminder> findAllByUserIdAndStatusAndReminderDateTimeGreaterThanEqualOrderByReminderDateTimeAsc(
            Long userId, ReminderStatus status, Instant from);

    List<Reminder> findAllByUserIdAndStatusAndReminderDateTimeLessThanOrderByReminderDateTimeAsc(
            Long userId, ReminderStatus status, Instant before);

    List<Reminder> findAllByUserIdAndReminderDateTimeGreaterThanEqualAndReminderDateTimeLessThanOrderByReminderDateTimeAsc(
            Long userId, Instant start, Instant end);

    Optional<Reminder> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, ReminderStatus status);

    long countByUserIdAndStatusAndReminderDateTimeGreaterThanEqual(
            Long userId, ReminderStatus status, Instant from);

    long countByUserIdAndStatusAndReminderDateTimeLessThan(
            Long userId, ReminderStatus status, Instant before);
}
