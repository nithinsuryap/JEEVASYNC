package com.jeevasync.budget.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record BudgetSummaryResponse(
        Long id,
        int year,
        int month,
        BigDecimal amount,
        BigDecimal spent,
        BigDecimal remaining,
        BigDecimal usagePercentage,
        BudgetWarning warning,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}
