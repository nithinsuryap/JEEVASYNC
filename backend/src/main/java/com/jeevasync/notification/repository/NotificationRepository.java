package com.jeevasync.notification.repository;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.notification.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("""
            SELECT n FROM Notification n
            WHERE n.userId = :userId
              AND (LOWER(n.title) LIKE :pattern ESCAPE '!'
                   OR LOWER(n.message) LIKE :pattern ESCAPE '!')
            ORDER BY n.createdAt DESC
            """)
    List<Notification> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    List<Notification> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    List<Notification> findAllByUserIdAndReadAtIsNullOrderByCreatedAtDesc(Long userId);

    Optional<Notification> findByIdAndUserId(Long id, Long userId);

    long countByUserIdAndReadAtIsNull(Long userId);

    @Modifying
    @Query("""
            UPDATE Notification n
            SET n.readAt = :readAt
            WHERE n.userId = :userId AND n.readAt IS NULL
            """)
    int markAllRead(@Param("userId") Long userId, @Param("readAt") Instant readAt);

    @Modifying
    @Query(value = """
            INSERT INTO notifications
                (user_id, reminder_id, notification_type, title, message, created_at)
            SELECT r.user_id,
                   r.id,
                   'REMINDER_DUE',
                   CONCAT('Reminder due: ', r.title),
                   COALESCE(NULLIF(r.description, ''), CONCAT('Your reminder "', r.title, '" is due.')),
                   :nowUtc
            FROM reminders r
            WHERE r.status = 'PENDING'
              AND r.reminder_date_time <= :nowUtc
            ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(notifications.id)
            """, nativeQuery = true)
    int insertDueReminderNotifications(@Param("nowUtc") LocalDateTime nowUtc);
}
