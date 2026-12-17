package com.jeevasync.dashboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.Clock;
import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;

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
import com.jeevasync.budget.dto.BudgetWarning;
import com.jeevasync.budget.service.BudgetService;
import com.jeevasync.subscription.dto.SubscriptionStatsResponse;
import com.jeevasync.subscription.service.SubscriptionService;
import com.jeevasync.subscription.dto.SubscriptionResponse;

class DashboardServiceTest {

    @Test
    void summaryUsesRealValuesForAllDashboardModules() {
        UserService users = mock(UserService.class);
        DocumentRepository documents = mock(DocumentRepository.class);
        TaskRepository tasks = mock(TaskRepository.class);
        ReminderRepository reminders = mock(ReminderRepository.class);
        ExpenseAnalyticsService analyticsService = mock(ExpenseAnalyticsService.class);
        BudgetService budgets = mock(BudgetService.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        Clock clock = Clock.systemUTC();
        when(users.getMe(7L)).thenReturn(new UserResponse(
                7L, "a@b.com", "Asha Rao", null, "Asia/Kolkata", "INR", "light", Instant.now()));
        when(documents.countByUserId(7L)).thenReturn(3L);
        when(tasks.countPending(7L)).thenReturn(5L);
        when(reminders.countByUserIdAndStatusAndReminderDateTimeGreaterThanEqual(
                org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq(ReminderStatus.PENDING),
                org.mockito.ArgumentMatchers.any(Instant.class))).thenReturn(2L);
        ExpenseAnalyticsResponse analytics = new ExpenseAnalyticsResponse(
                "2026-12", BigDecimal.valueOf(1250), 2, List.of(), List.of(), List.of());
        when(analyticsService.analytics(7L, null)).thenReturn(analytics);
        BudgetSummaryResponse budget = new BudgetSummaryResponse(
                1L, 2026, 12, BigDecimal.valueOf(5000), BigDecimal.valueOf(1250),
                BigDecimal.valueOf(3750), BigDecimal.valueOf(25), BudgetWarning.NONE,
                null, null);
        when(budgets.current(7L, null)).thenReturn(budget);
        SubscriptionStatsResponse subscriptionStats =
                new SubscriptionStatsResponse(2, BigDecimal.valueOf(499), 1, 2);
        when(subscriptions.stats(7L)).thenReturn(subscriptionStats);
        when(subscriptions.upcoming(7L, 30)).thenReturn(List.<SubscriptionResponse>of());

        DashboardSummary s = new DashboardService(
                users, documents, tasks, reminders, analyticsService,
                budgets, subscriptions, clock).summaryFor(7L);

        assertEquals("Asha Rao", s.fullName());
        assertEquals("INR", s.currency());
        assertNotNull(s.generatedAt());
        assertEquals(3L, s.totalDocuments());
        assertEquals(5L, s.pendingTasks());
        assertEquals(2L, s.upcomingReminders());
        assertEquals(BigDecimal.valueOf(1250), s.monthlyExpenses());
        assertEquals(budget, s.currentBudget());
        assertEquals(subscriptionStats, s.subscriptionStats());
        assertEquals(List.of(), s.upcomingSubscriptions());
        assertEquals(List.of(), s.spendingTrend());
        assertEquals(List.of(), s.recentExpenses());
        verify(users).getMe(7L);
    }
}
