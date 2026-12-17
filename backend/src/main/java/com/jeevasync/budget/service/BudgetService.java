package com.jeevasync.budget.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;

import com.jeevasync.budget.dto.BudgetRequest;
import com.jeevasync.budget.dto.BudgetSummaryResponse;
import com.jeevasync.budget.dto.BudgetWarning;
import com.jeevasync.budget.entity.MonthlyBudget;
import com.jeevasync.budget.repository.BudgetRepository;
import com.jeevasync.exception.ApiException;
import com.jeevasync.expense.repository.ExpenseRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class BudgetService {

    private static final BigDecimal EIGHTY_PERCENT = new BigDecimal("80");
    private static final BigDecimal ONE_HUNDRED_PERCENT = new BigDecimal("100");

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public BudgetService(
            BudgetRepository budgetRepository,
            ExpenseRepository expenseRepository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.budgetRepository = budgetRepository;
        this.expenseRepository = expenseRepository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional
    public BudgetSummaryResponse create(Long userId, BudgetRequest request) {
        if (budgetRepository.findByUserIdAndYearAndMonth(userId, request.year(), request.month()).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "BUDGET_ALREADY_EXISTS",
                    "A budget already exists for that month.");
        }
        MonthlyBudget budget = new MonthlyBudget();
        budget.setUserId(userId);
        apply(budget, request);
        try {
            return summarize(budgetRepository.save(budget));
        } catch (DataIntegrityViolationException exception) {
            throw new ApiException(
                    HttpStatus.CONFLICT, "BUDGET_ALREADY_EXISTS",
                    "A budget already exists for that month.");
        }
    }

    @Transactional(readOnly = true)
    public List<BudgetSummaryResponse> list(Long userId) {
        return budgetRepository.findAllByUserIdOrderByYearDescMonthDesc(userId)
                .stream()
                .map(this::summarize)
                .toList();
    }

    @Transactional(readOnly = true)
    public BudgetSummaryResponse current(Long userId, String monthValue) {
        YearMonth month = resolveMonth(userId, monthValue);
        MonthlyBudget budget = budgetRepository.findByUserIdAndYearAndMonth(
                        userId, month.getYear(), month.getMonthValue())
                .orElse(null);
        if (budget != null) {
            return summarize(budget);
        }
        BigDecimal spent = spending(userId, month);
        return new BudgetSummaryResponse(
                null,
                month.getYear(),
                month.getMonthValue(),
                null,
                spent,
                null,
                null,
                BudgetWarning.NONE,
                null,
                null);
    }

    @Transactional
    public BudgetSummaryResponse update(Long userId, Long budgetId, BudgetRequest request) {
        MonthlyBudget budget = findOwned(userId, budgetId);
        if (budget.getYear() != request.year() || budget.getMonth() != request.month()) {
            budgetRepository.findByUserIdAndYearAndMonth(userId, request.year(), request.month())
                    .filter(existing -> !existing.getId().equals(budgetId))
                    .ifPresent(existing -> {
                        throw new ApiException(
                                HttpStatus.CONFLICT, "BUDGET_ALREADY_EXISTS",
                                "A budget already exists for that month.");
                    });
        }
        apply(budget, request);
        return summarize(budgetRepository.save(budget));
    }

    @Transactional
    public void delete(Long userId, Long budgetId) {
        budgetRepository.delete(findOwned(userId, budgetId));
    }

    private BudgetSummaryResponse summarize(MonthlyBudget budget) {
        YearMonth month = YearMonth.of(budget.getYear(), budget.getMonth());
        BigDecimal spent = spending(budget.getUserId(), month);
        BigDecimal remaining = budget.getAmount().subtract(spent);
        BigDecimal percentage = spent.multiply(ONE_HUNDRED_PERCENT)
                .divide(budget.getAmount(), 2, RoundingMode.HALF_UP);
        BudgetWarning warning = spent.compareTo(budget.getAmount()) > 0
                ? BudgetWarning.EXCEEDED
                : spent.multiply(ONE_HUNDRED_PERCENT)
                        .compareTo(budget.getAmount().multiply(EIGHTY_PERCENT)) >= 0
                        ? BudgetWarning.NEAR_LIMIT : BudgetWarning.NONE;
        return new BudgetSummaryResponse(
                budget.getId(),
                budget.getYear(),
                budget.getMonth(),
                budget.getAmount(),
                spent,
                remaining,
                percentage,
                warning,
                budget.getCreatedAt(),
                budget.getUpdatedAt());
    }

    private BigDecimal spending(Long userId, YearMonth month) {
        BigDecimal amount = expenseRepository.sumByUserAndDateRange(
                userId, month.atDay(1), month.atEndOfMonth());
        return amount == null ? BigDecimal.ZERO : amount;
    }

    private MonthlyBudget findOwned(Long userId, Long budgetId) {
        return budgetRepository.findByIdAndUserId(budgetId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "BUDGET_NOT_FOUND", "Budget not found."));
    }

    private YearMonth resolveMonth(Long userId, String monthValue) {
        if (monthValue == null || monthValue.isBlank()) {
            return YearMonth.now(clock.withZone(profileZone(userId)));
        }
        try {
            return YearMonth.parse(monthValue);
        } catch (RuntimeException exception) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Month must use the YYYY-MM format.");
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

    private static void apply(MonthlyBudget budget, BudgetRequest request) {
        budget.setYear(request.year());
        budget.setMonth(request.month());
        budget.setAmount(request.amount());
    }
}
