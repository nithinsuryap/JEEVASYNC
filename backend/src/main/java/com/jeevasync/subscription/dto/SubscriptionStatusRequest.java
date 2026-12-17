package com.jeevasync.subscription.dto;

import com.jeevasync.subscription.entity.SubscriptionStatus;

import jakarta.validation.constraints.NotNull;

public record SubscriptionStatusRequest(@NotNull SubscriptionStatus status) {
}
