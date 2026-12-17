package com.jeevasync.expense.repository;

import java.math.BigDecimal;

public interface MonthlyExpenseAggregate {
    Integer getYear();
    Integer getMonth();
    BigDecimal getTotalSpent();
    Long getExpenseCount();
}
