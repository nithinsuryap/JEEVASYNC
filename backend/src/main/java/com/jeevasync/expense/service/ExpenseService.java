package com.jeevasync.expense.service;

import java.time.LocalDate;
import java.time.Clock;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.expense.dto.ExpenseRequest;
import com.jeevasync.expense.dto.ExpenseResponse;
import com.jeevasync.expense.entity.Expense;
import com.jeevasync.expense.entity.ExpenseCategory;
import com.jeevasync.expense.repository.ExpenseRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class ExpenseService {

    private final ExpenseRepository repository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public ExpenseService(
            ExpenseRepository repository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.repository = repository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional
    public ExpenseResponse create(Long userId, ExpenseRequest request) {
        validateExpenseDate(userId, request.expenseDate());
        Expense expense = new Expense();
        expense.setUserId(userId);
        apply(expense, request);
        return ExpenseResponse.from(repository.save(expense));
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> list(
            Long userId,
            ExpenseCategory category,
            LocalDate startDate,
            LocalDate endDate,
            String search) {
        validateSearch(search);
        validateDateRange(startDate, endDate);
        String query = search == null || search.isBlank() ? null : search.trim();
        return repository.findExpenses(userId, category, startDate, endDate, query)
                .stream()
                .map(ExpenseResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpenseResponse get(Long userId, Long expenseId) {
        return ExpenseResponse.from(findOwned(userId, expenseId));
    }

    @Transactional
    public ExpenseResponse update(Long userId, Long expenseId, ExpenseRequest request) {
        validateExpenseDate(userId, request.expenseDate());
        Expense expense = findOwned(userId, expenseId);
        apply(expense, request);
        return ExpenseResponse.from(repository.save(expense));
    }

    @Transactional
    public void delete(Long userId, Long expenseId) {
        repository.delete(findOwned(userId, expenseId));
    }

    private Expense findOwned(Long userId, Long expenseId) {
        return repository.findByIdAndUserId(expenseId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "EXPENSE_NOT_FOUND", "Expense not found."));
    }

    private void validateExpenseDate(Long userId, LocalDate expenseDate) {
        LocalDate today = LocalDate.now(clock.withZone(profileZone(userId)));
        if (expenseDate.isAfter(today)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Expense date cannot be in the future.");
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

    private static void validateSearch(String search) {
        if (search != null && search.length() > 150) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Search must be 150 characters or fewer.");
        }
    }

    private static void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Start date must be on or before end date.");
        }
    }

    private static void apply(Expense expense, ExpenseRequest request) {
        expense.setTitle(request.title().trim());
        expense.setDescription(request.description());
        expense.setAmount(request.amount());
        expense.setCategory(request.category());
        expense.setExpenseDate(request.expenseDate());
        expense.setPaymentMethod(request.paymentMethod());
    }
}
