package com.jeevasync.task.repository;

import java.util.List;
import java.util.Optional;
import java.time.LocalDate;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.task.entity.Task;
import com.jeevasync.task.entity.TaskPriority;
import com.jeevasync.task.entity.TaskStatus;

public interface TaskRepository extends JpaRepository<Task, Long> {

    @Query("""
            SELECT t FROM Task t
            WHERE t.userId = :userId
              AND (LOWER(t.title) LIKE :pattern ESCAPE '!'
                   OR LOWER(COALESCE(t.description, '')) LIKE :pattern ESCAPE '!')
            ORDER BY t.updatedAt DESC
            """)
    List<Task> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    @Query("""
            SELECT t FROM Task t
            WHERE t.userId = :userId
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:status IS NULL OR t.status = :status)
              AND (:status IS NULL OR :status = :completedStatus
                    OR t.dueDate IS NULL OR t.dueDate >= :today)
            ORDER BY t.dueDate ASC, t.createdAt DESC
            """)
    List<Task> findTasks(
            @Param("userId") Long userId,
            @Param("status") TaskStatus status,
            @Param("priority") TaskPriority priority,
            @Param("search") String search,
            @Param("today") LocalDate today,
            @Param("completedStatus") TaskStatus completedStatus);

    @Query("""
            SELECT t FROM Task t
            WHERE t.userId = :userId
              AND t.status <> :completedStatus
              AND t.dueDate IS NOT NULL
              AND t.dueDate < :today
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY t.dueDate ASC, t.createdAt DESC
            """)
    List<Task> findOverdueTasks(
            @Param("userId") Long userId,
            @Param("today") LocalDate today,
            @Param("priority") TaskPriority priority,
            @Param("search") String search,
            @Param("completedStatus") TaskStatus completedStatus);

    Optional<Task> findByIdAndUserId(Long id, Long userId);

    List<Task> findAllByUserIdAndDueDateBetweenOrderByDueDateAsc(
            Long userId, LocalDate start, LocalDate end);

    long countByUserId(Long userId);

    long countByUserIdAndStatus(Long userId, TaskStatus status);

    long countByUserIdAndStatusAndDueDateIsNull(Long userId, TaskStatus status);

    long countByUserIdAndStatusAndDueDateGreaterThanEqual(
            Long userId, TaskStatus status, LocalDate dueDate);

    @Query("""
            SELECT COUNT(t) FROM Task t
            WHERE t.userId = :userId
              AND t.status IN (com.jeevasync.task.entity.TaskStatus.TODO,
                               com.jeevasync.task.entity.TaskStatus.IN_PROGRESS)
            """)
    long countPending(@Param("userId") Long userId);

    @Query("""
            SELECT COUNT(t) FROM Task t
            WHERE t.userId = :userId
              AND t.status <> :completedStatus
              AND t.dueDate < :today
            """)
    long countOverdue(
            @Param("userId") Long userId,
            @Param("today") LocalDate today,
            @Param("completedStatus") TaskStatus completedStatus);
}
