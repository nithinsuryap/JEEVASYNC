package com.jeevasync.task.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.task.dto.TaskRequest;
import com.jeevasync.task.dto.TaskResponse;
import com.jeevasync.task.dto.TaskStatsResponse;
import com.jeevasync.task.entity.Task;
import com.jeevasync.task.entity.TaskPriority;
import com.jeevasync.task.entity.TaskStatus;
import com.jeevasync.task.repository.TaskRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class TaskService {

    private final TaskRepository repository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public TaskService(
            TaskRepository repository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.repository = repository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional
    public TaskResponse create(Long userId, TaskRequest request) {
        Task task = new Task();
        task.setUserId(userId);
        apply(task, request);
        return toResponse(repository.save(task), todayFor(userId));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list(
            Long userId,
            TaskStatus status,
            TaskPriority priority,
            String search,
            boolean overdueOnly) {
        if (search != null && search.length() > 150) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Search must be 150 characters or fewer.");
        }
        if (overdueOnly && status != null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Choose either the overdue filter or a task status filter.");
        }
        String query = search == null || search.isBlank() ? null : search.trim();
        LocalDate today = todayFor(userId);
        List<Task> result = overdueOnly
                ? repository.findOverdueTasks(
                        userId, today, priority, query, TaskStatus.COMPLETED)
                : repository.findTasks(
                        userId, status, priority, query, today, TaskStatus.COMPLETED);
        return result.stream()
                .map(task -> toResponse(task, today))
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse get(Long userId, Long taskId) {
        LocalDate today = todayFor(userId);
        return toResponse(findOwned(userId, taskId), today);
    }

    @Transactional
    public TaskResponse update(Long userId, Long taskId, TaskRequest request) {
        Task task = findOwned(userId, taskId);
        apply(task, request);
        return toResponse(repository.save(task), todayFor(userId));
    }

    @Transactional
    public void delete(Long userId, Long taskId) {
        repository.delete(findOwned(userId, taskId));
    }

    @Transactional
    public TaskResponse changeStatus(Long userId, Long taskId, TaskStatus status) {
        Task task = findOwned(userId, taskId);
        task.setStatus(status);
        return toResponse(repository.save(task), todayFor(userId));
    }

    @Transactional(readOnly = true)
    public TaskStatsResponse stats(Long userId) {
        LocalDate today = todayFor(userId);
        long todo = countNotOverdue(userId, TaskStatus.TODO, today);
        long inProgress = countNotOverdue(userId, TaskStatus.IN_PROGRESS, today);
        long completed = repository.countByUserIdAndStatus(userId, TaskStatus.COMPLETED);
        long overdue = repository.countOverdue(userId, today, TaskStatus.COMPLETED);
        return new TaskStatsResponse(
                repository.countByUserId(userId),
                todo,
                inProgress,
                completed,
                overdue);
    }

    private long countNotOverdue(Long userId, TaskStatus status, LocalDate today) {
        return repository.countByUserIdAndStatusAndDueDateIsNull(userId, status)
                + repository.countByUserIdAndStatusAndDueDateGreaterThanEqual(userId, status, today);
    }

    private LocalDate todayFor(Long userId) {
        ZoneId zone = profileRepository.findByUser_Id(userId)
                .map(UserProfile::getTimezone)
                .map(ZoneId::of)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Profile not found."));
        return LocalDate.ofInstant(clock.instant(), zone);
    }

    private Task findOwned(Long userId, Long taskId) {
        return repository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "TASK_NOT_FOUND", "Task not found."));
    }

    private static void apply(Task task, TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setDescription(request.description());
        task.setPriority(request.priority());
        task.setDueDate(request.dueDate());
    }

    private static TaskResponse toResponse(Task task, LocalDate today) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                isOverdue(task, today),
                task.getCreatedAt(),
                task.getUpdatedAt());
    }

    private static boolean isOverdue(Task task, LocalDate today) {
        return task.getStatus() != TaskStatus.COMPLETED
                && task.getDueDate() != null
                && task.getDueDate().isBefore(today);
    }
}
