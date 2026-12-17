package com.jeevasync.expense.dto;

import java.math.BigDecimal;

public record MonthlySpendResponse(String month, BigDecimal totalSpent, long expenseCount) {
}
