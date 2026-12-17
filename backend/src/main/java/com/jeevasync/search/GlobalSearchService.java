package com.jeevasync.search;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;
import java.util.stream.Stream;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.budget.entity.MonthlyBudget;
import com.jeevasync.budget.repository.BudgetRepository;
import com.jeevasync.document.entity.Document;
import com.jeevasync.document.repository.DocumentRepository;
import com.jeevasync.exception.ApiException;
import com.jeevasync.expense.entity.Expense;
import com.jeevasync.expense.repository.ExpenseRepository;
import com.jeevasync.notification.entity.Notification;
import com.jeevasync.notification.repository.NotificationRepository;
import com.jeevasync.reminder.entity.Reminder;
import com.jeevasync.reminder.repository.ReminderRepository;
import com.jeevasync.search.dto.GlobalSearchResponse;
import com.jeevasync.search.dto.SearchGroup;
import com.jeevasync.search.dto.SearchResultItem;
import com.jeevasync.subscription.entity.Subscription;
import com.jeevasync.subscription.repository.SubscriptionRepository;
import com.jeevasync.task.entity.Task;
import com.jeevasync.task.repository.TaskRepository;

@Service
public class GlobalSearchService {

    private static final int MAX_RESULTS_PER_CATEGORY = 5;
    private static final int MAX_QUERY_LENGTH = 100;
    private static final int MAX_DESCRIPTION_LENGTH = 140;

    private final TaskRepository taskRepository;
    private final ReminderRepository reminderRepository;
    private final DocumentRepository documentRepository;
    private final ExpenseRepository expenseRepository;
    private final BudgetRepository budgetRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final NotificationRepository notificationRepository;

    public GlobalSearchService(
            TaskRepository taskRepository,
            ReminderRepository reminderRepository,
            DocumentRepository documentRepository,
            ExpenseRepository expenseRepository,
            BudgetRepository budgetRepository,
            SubscriptionRepository subscriptionRepository,
            NotificationRepository notificationRepository) {
        this.taskRepository = taskRepository;
        this.reminderRepository = reminderRepository;
        this.documentRepository = documentRepository;
        this.expenseRepository = expenseRepository;
        this.budgetRepository = budgetRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public GlobalSearchResponse search(Long userId, String query) {
        String normalizedQuery = normalizeQuery(query);
        if (normalizedQuery.isEmpty()) {
            return new GlobalSearchResponse("", List.of());
        }

        String pattern = toLikePattern(normalizedQuery.toLowerCase(Locale.ROOT));
        var pageable = PageRequest.of(0, MAX_RESULTS_PER_CATEGORY);
        List<SearchGroup> groups = new ArrayList<>();

        addGroup(groups, "Tasks", taskRepository.searchForGlobal(userId, pattern, pageable),
                "TASK", task -> task.getTitle(), task -> task.getDescription());
        addGroup(groups, "Reminders", reminderRepository.searchForGlobal(userId, pattern, pageable),
                "REMINDER", reminder -> reminder.getTitle(), reminder -> reminder.getDescription());
        addGroup(groups, "Documents", documentRepository.searchForGlobal(userId, pattern, pageable),
                "DOCUMENT", Document::getOriginalFilename, document -> document.getContentType());
        addGroup(groups, "Expenses", expenseRepository.searchForGlobal(userId, pattern, pageable),
                "EXPENSE", Expense::getTitle, expense -> join(
                        expense.getCategory(), expense.getExpenseDate(), expense.getAmount()));
        addGroup(groups, "Budgets", budgetRepository.searchForGlobal(userId, pattern, pageable),
                "BUDGET", GlobalSearchService::budgetTitle,
                budget -> "Monthly budget · " + budget.getAmount());
        addGroup(groups, "Subscriptions", subscriptionRepository.searchForGlobal(userId, pattern, pageable),
                "SUBSCRIPTION", Subscription::getName, subscription -> join(
                        subscription.getBillingCycle(), subscription.getNextBillingDate(),
                        subscription.getDescription()));
        addGroup(groups, "Notifications", notificationRepository.searchForGlobal(userId, pattern, pageable),
                "NOTIFICATION", Notification::getTitle, Notification::getMessage);

        return new GlobalSearchResponse(normalizedQuery, List.copyOf(groups));
    }

    private static String normalizeQuery(String query) {
        if (query == null) {
            return "";
        }
        String normalized = Normalizer.normalize(query, Normalizer.Form.NFKC)
                .replaceAll("[\\p{Cc}\\p{Cf}]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (normalized.length() > MAX_QUERY_LENGTH) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_FAILED",
                    "Search queries must be 100 characters or fewer.");
        }
        return normalized;
    }

    private static String toLikePattern(String query) {
        String escaped = query
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");
        return "%" + escaped + "%";
    }

    private static <T> void addGroup(
            List<SearchGroup> groups,
            String category,
            List<T> entities,
            String type,
            Function<T, String> title,
            Function<T, String> description) {
        if (entities.isEmpty()) {
            return;
        }
        List<SearchResultItem> results = entities.stream()
                .map(entity -> new SearchResultItem(
                        type,
                        idOf(entity),
                        safeText(title.apply(entity), "Untitled"),
                        safeText(description.apply(entity), "")))
                .toList();
        groups.add(new SearchGroup(category, results));
    }

    private static Long idOf(Object entity) {
        if (entity instanceof Task task) return task.getId();
        if (entity instanceof Reminder reminder) return reminder.getId();
        if (entity instanceof Document document) return document.getId();
        if (entity instanceof Expense expense) return expense.getId();
        if (entity instanceof MonthlyBudget budget) return budget.getId();
        if (entity instanceof Subscription subscription) return subscription.getId();
        if (entity instanceof Notification notification) return notification.getId();
        throw new IllegalArgumentException("Unsupported global search result type.");
    }

    private static String budgetTitle(MonthlyBudget budget) {
        return "Monthly budget · %04d-%02d".formatted(budget.getYear(), budget.getMonth());
    }

    private static String join(Object first, Object second, Object third) {
        return Stream.of(first, second, third)
                .filter(value -> value != null && !value.toString().isBlank())
                .map(Object::toString)
                .reduce((left, right) -> left + " · " + right)
                .orElse("");
    }

    private static String safeText(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        String cleaned = value.replaceAll("[\\p{Cc}\\p{Cf}]", " ").replaceAll("\\s+", " ").trim();
        return cleaned.length() <= MAX_DESCRIPTION_LENGTH
                ? cleaned
                : cleaned.substring(0, MAX_DESCRIPTION_LENGTH - 1) + "…";
    }
}
