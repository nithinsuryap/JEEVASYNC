package com.jeevasync.dashboard.dto;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Dashboard numbers for the signed-in user.
 * A null count means "that module is not built yet" - the UI shows "Not available yet"
 * instead of a fake zero. Each module phase fills in its own field.
 */
public record DashboardSummary(
        String fullName,
        String currency,
        Instant generatedAt,
        Long totalDocuments,
        Long pendingTasks,
        Long upcomingReminders,
        BigDecimal monthlyExpenses) {
}
