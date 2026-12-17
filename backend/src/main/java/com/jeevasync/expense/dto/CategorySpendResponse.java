package com.jeevasync.expense.dto;

import java.math.BigDecimal;

import com.jeevasync.expense.entity.ExpenseCategory;

public record CategorySpendResponse(ExpenseCategory category, BigDecimal amount, long expenseCount) {
}
