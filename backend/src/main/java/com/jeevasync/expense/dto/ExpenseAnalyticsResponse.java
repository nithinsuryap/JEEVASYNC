package com.jeevasync.expense.dto;

import java.math.BigDecimal;
import java.util.List;

public record ExpenseAnalyticsResponse(
        String month,
        BigDecimal totalSpent,
        long expenseCount,
        List<CategorySpendResponse> categories,
        List<ExpenseResponse> recentExpenses,
        List<MonthlySpendResponse> spendingTrend) {
}
