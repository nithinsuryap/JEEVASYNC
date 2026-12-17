package com.jeevasync.subscription.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.jeevasync.expense.entity.ExpenseCategory;
import com.jeevasync.expense.entity.PaymentMethod;
import com.jeevasync.subscription.entity.BillingCycle;
import com.jeevasync.subscription.entity.SubscriptionStatus;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SubscriptionRequest(
        @NotBlank @Size(max = 150) String name,
        @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal amount,
        @NotNull BillingCycle billingCycle,
        @NotNull LocalDate nextBillingDate,
        @NotNull ExpenseCategory category,
        @NotNull PaymentMethod paymentMethod,
        @NotNull SubscriptionStatus status,
        @Size(max = 5000) String description) {
}
