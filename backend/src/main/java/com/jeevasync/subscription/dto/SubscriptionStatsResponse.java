package com.jeevasync.subscription.dto;

import java.math.BigDecimal;

public record SubscriptionStatsResponse(
        long activeCount,
        BigDecimal activeMonthlyCost,
        long renewalsNext7Days,
        long renewalsNext30Days) {
}
