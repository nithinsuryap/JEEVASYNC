package com.jeevasync.dashboard.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.jeevasync.budget.dto.BudgetSummaryResponse;
import com.jeevasync.expense.dto.ExpenseResponse;
import com.jeevasync.expense.dto.MonthlySpendResponse;
import com.jeevasync.subscription.dto.SubscriptionResponse;
import com.jeevasync.subscription.dto.SubscriptionStatsResponse;

public record DashboardSummary(
        String fullName,
        String currency,
        Instant generatedAt,
        Long totalDocuments,
        Long pendingTasks,
        Long upcomingReminders,
        BigDecimal monthlyExpenses,
        BudgetSummaryResponse currentBudget,
        SubscriptionStatsResponse subscriptionStats,
        List<SubscriptionResponse> upcomingSubscriptions,
        List<MonthlySpendResponse> spendingTrend,
        List<ExpenseResponse> recentExpenses) {
}
