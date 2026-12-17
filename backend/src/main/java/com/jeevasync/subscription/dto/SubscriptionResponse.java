package com.jeevasync.subscription.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.jeevasync.expense.entity.ExpenseCategory;
import com.jeevasync.expense.entity.PaymentMethod;
import com.jeevasync.subscription.entity.BillingCycle;
import com.jeevasync.subscription.entity.SubscriptionStatus;

public record SubscriptionResponse(
        Long id,
        String name,
        BigDecimal amount,
        BigDecimal monthlyEquivalent,
        BillingCycle billingCycle,
        LocalDate nextBillingDate,
        ExpenseCategory category,
        PaymentMethod paymentMethod,
        SubscriptionStatus status,
        String description,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}
