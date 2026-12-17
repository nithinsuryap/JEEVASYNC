package com.jeevasync.dashboard;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

import org.springframework.stereotype.Service;

import com.jeevasync.dashboard.dto.DashboardSummary;
import com.jeevasync.user.UserService;
import com.jeevasync.user.dto.UserResponse;
import com.jeevasync.document.repository.DocumentRepository;
import com.jeevasync.task.repository.TaskRepository;
import com.jeevasync.reminder.repository.ReminderRepository;
import com.jeevasync.reminder.entity.ReminderStatus;
import com.jeevasync.expense.dto.ExpenseAnalyticsResponse;
import com.jeevasync.expense.service.ExpenseAnalyticsService;
import com.jeevasync.budget.dto.BudgetSummaryResponse;
import com.jeevasync.budget.service.BudgetService;
import com.jeevasync.subscription.dto.SubscriptionStatsResponse;
import com.jeevasync.subscription.service.SubscriptionService;
import com.jeevasync.subscription.dto.SubscriptionResponse;

@Service
public class DashboardService {

    private final UserService userService;
    private final DocumentRepository documentRepository;
    private final TaskRepository taskRepository;
    private final ReminderRepository reminderRepository;
    private final ExpenseAnalyticsService expenseAnalyticsService;
    private final BudgetService budgetService;
    private final SubscriptionService subscriptionService;
    private final Clock clock;

    public DashboardService(
            UserService userService,
            DocumentRepository documentRepository,
            TaskRepository taskRepository,
            ReminderRepository reminderRepository,
            ExpenseAnalyticsService expenseAnalyticsService,
            BudgetService budgetService,
            SubscriptionService subscriptionService,
            Clock clock) {
        this.userService = userService;
        this.documentRepository = documentRepository;
        this.taskRepository = taskRepository;
        this.reminderRepository = reminderRepository;
        this.expenseAnalyticsService = expenseAnalyticsService;
        this.budgetService = budgetService;
        this.subscriptionService = subscriptionService;
        this.clock = clock;
    }

    public DashboardSummary summaryFor(Long userId) {
        UserResponse me = userService.getMe(userId);
        ExpenseAnalyticsResponse analytics =
                expenseAnalyticsService.analytics(userId, null);
        BudgetSummaryResponse currentBudget =
                budgetService.current(userId, null);
        SubscriptionStatsResponse subscriptionStats =
                subscriptionService.stats(userId);
        List<SubscriptionResponse> upcomingSubscriptions =
                subscriptionService.upcoming(userId, 30);

        Instant now = Instant.now(clock);

        return new DashboardSummary(
                me.fullName(),
                me.currency(),
                now,
                documentRepository.countByUserId(userId),
                taskRepository.countPending(userId),
                reminderRepository.countByUserIdAndStatusAndReminderDateTimeGreaterThanEqual(
                        userId, ReminderStatus.PENDING, now),
                analytics.totalSpent(),
                currentBudget,
                subscriptionStats,
                upcomingSubscriptions,
                analytics.spendingTrend(),
                analytics.recentExpenses());
    }
}
