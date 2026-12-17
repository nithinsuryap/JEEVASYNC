package com.jeevasync.expense.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.expense.dto.CategorySpendResponse;
import com.jeevasync.expense.dto.ExpenseAnalyticsResponse;
import com.jeevasync.expense.dto.ExpenseResponse;
import com.jeevasync.expense.dto.MonthlySpendResponse;
import com.jeevasync.expense.repository.ExpenseRepository;
import com.jeevasync.expense.repository.MonthlyExpenseAggregate;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class ExpenseAnalyticsService {

    private static final int DEFAULT_TREND_MONTHS = 6;
    private static final int MAX_TREND_MONTHS = 24;

    private final ExpenseRepository expenseRepository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public ExpenseAnalyticsService(
            ExpenseRepository expenseRepository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.expenseRepository = expenseRepository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ExpenseAnalyticsResponse analytics(Long userId, String monthValue) {
        YearMonth selectedMonth = resolveMonth(userId, monthValue);
        LocalDate start = selectedMonth.atDay(1);
        LocalDate end = selectedMonth.atEndOfMonth();
        List<CategorySpendResponse> categories = expenseRepository.totalsByCategory(userId, start, end);
        List<ExpenseResponse> recent = expenseRepository
                .findTop5ByUserIdAndExpenseDateBetweenOrderByExpenseDateDescCreatedAtDesc(userId, start, end)
                .stream()
                .map(ExpenseResponse::from)
                .toList();
        List<MonthlySpendResponse> trend = monthly(userId, selectedMonth, DEFAULT_TREND_MONTHS);
        return new ExpenseAnalyticsResponse(
                selectedMonth.toString(),
                expenseRepository.sumByUserAndDateRange(userId, start, end),
                expenseRepository.countByUserIdAndExpenseDateBetween(userId, start, end),
                categories,
                recent,
                trend);
    }

    @Transactional(readOnly = true)
    public List<MonthlySpendResponse> monthly(Long userId, String monthValue, int months) {
        return monthly(userId, resolveMonth(userId, monthValue), months);
    }

    @Transactional(readOnly = true)
    public List<CategorySpendResponse> categories(Long userId, String monthValue) {
        YearMonth selectedMonth = resolveMonth(userId, monthValue);
        return expenseRepository.totalsByCategory(
                userId, selectedMonth.atDay(1), selectedMonth.atEndOfMonth());
    }

    private List<MonthlySpendResponse> monthly(Long userId, YearMonth selectedMonth, int months) {
        if (months < 1 || months > MAX_TREND_MONTHS) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Months must be between 1 and " + MAX_TREND_MONTHS + ".");
        }
        YearMonth firstMonth = selectedMonth.minusMonths(months - 1L);
        Map<YearMonth, MonthlyExpenseAggregate> totals = expenseRepository.monthlyTotals(
                        userId,
                        firstMonth.atDay(1),
                        selectedMonth.atEndOfMonth())
                .stream()
                .collect(Collectors.toMap(
                        row -> YearMonth.of(row.getYear(), row.getMonth()),
                        Function.identity()));
        return IntStream.range(0, months)
                .mapToObj(index -> {
                    YearMonth month = firstMonth.plusMonths(index);
                    MonthlyExpenseAggregate total = totals.get(month);
                    return new MonthlySpendResponse(
                            month.toString(),
                            total == null || total.getTotalSpent() == null
                                    ? BigDecimal.ZERO : total.getTotalSpent(),
                            total == null || total.getExpenseCount() == null
                                    ? 0 : total.getExpenseCount());
                })
                .toList();
    }

    private YearMonth resolveMonth(Long userId, String monthValue) {
        if (monthValue == null || monthValue.isBlank()) {
            return YearMonth.now(clock.withZone(profileZone(userId)));
        }
        try {
            return YearMonth.parse(monthValue);
        } catch (RuntimeException exception) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Month must use the YYYY-MM format.");
        }
    }

    private ZoneId profileZone(Long userId) {
        String timezone = profileRepository.findByUser_Id(userId)
                .map(UserProfile::getTimezone)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Profile not found."));
        try {
            return ZoneId.of(timezone);
        } catch (RuntimeException exception) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "INVALID_PROFILE_TIMEZONE", "Profile timezone is invalid.");
        }
    }
}
