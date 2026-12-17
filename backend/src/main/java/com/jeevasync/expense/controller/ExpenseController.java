package com.jeevasync.expense.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jeevasync.expense.dto.CategorySpendResponse;
import com.jeevasync.expense.dto.ExpenseAnalyticsResponse;
import com.jeevasync.expense.dto.ExpenseRequest;
import com.jeevasync.expense.dto.ExpenseResponse;
import com.jeevasync.expense.dto.MonthlySpendResponse;
import com.jeevasync.expense.entity.ExpenseCategory;
import com.jeevasync.expense.service.ExpenseAnalyticsService;
import com.jeevasync.expense.service.ExpenseService;
import com.jeevasync.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/expenses")
public class ExpenseController {

    private final ExpenseService service;
    private final ExpenseAnalyticsService analyticsService;

    public ExpenseController(ExpenseService service, ExpenseAnalyticsService analyticsService) {
        this.service = service;
        this.analyticsService = analyticsService;
    }

    @PostMapping
    public ResponseEntity<ExpenseResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ExpenseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(CurrentUser.id(jwt), request));
    }

    @GetMapping
    public List<ExpenseResponse> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) ExpenseCategory category,
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(required = false) String search) {
        return service.list(CurrentUser.id(jwt), category, startDate, endDate, search);
    }

    @GetMapping("/analytics")
    public ExpenseAnalyticsResponse analytics(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String month) {
        return analyticsService.analytics(CurrentUser.id(jwt), month);
    }

    @GetMapping("/analytics/monthly")
    public List<MonthlySpendResponse> monthlyAnalytics(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String month,
            @RequestParam(defaultValue = "6") int months) {
        return analyticsService.monthly(CurrentUser.id(jwt), month, months);
    }

    @GetMapping("/analytics/categories")
    public List<CategorySpendResponse> categoryAnalytics(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String month) {
        return analyticsService.categories(CurrentUser.id(jwt), month);
    }

    @GetMapping("/{id}")
    public ExpenseResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    public ExpenseResponse update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody ExpenseRequest request) {
        return service.update(CurrentUser.id(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(CurrentUser.id(jwt), id);
        return ResponseEntity.noContent().build();
    }
}
