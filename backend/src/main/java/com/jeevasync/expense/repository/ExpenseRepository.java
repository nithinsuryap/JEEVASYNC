package com.jeevasync.expense.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.expense.dto.CategorySpendResponse;
import com.jeevasync.expense.entity.Expense;
import com.jeevasync.expense.entity.ExpenseCategory;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    @Query("""
            SELECT e FROM Expense e
            WHERE e.userId = :userId
              AND (LOWER(e.title) LIKE :pattern ESCAPE '!'
                   OR LOWER(COALESCE(e.description, '')) LIKE :pattern ESCAPE '!')
            ORDER BY e.expenseDate DESC, e.createdAt DESC
            """)
    List<Expense> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    @Query("""
            SELECT e FROM Expense e
            WHERE e.userId = :userId
              AND (:category IS NULL OR e.category = :category)
              AND (:startDate IS NULL OR e.expenseDate >= :startDate)
              AND (:endDate IS NULL OR e.expenseDate <= :endDate)
              AND (:search IS NULL
                   OR LOWER(e.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(e.description, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY e.expenseDate DESC, e.createdAt DESC
            """)
    List<Expense> findExpenses(
            @Param("userId") Long userId,
            @Param("category") ExpenseCategory category,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("search") String search);

    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    List<Expense> findTop5ByUserIdAndExpenseDateBetweenOrderByExpenseDateDescCreatedAtDesc(
            Long userId, LocalDate startDate, LocalDate endDate);

    long countByUserIdAndExpenseDateBetween(Long userId, LocalDate startDate, LocalDate endDate);

    @Query("""
            SELECT COALESCE(SUM(e.amount), 0)
            FROM Expense e
            WHERE e.userId = :userId
              AND e.expenseDate BETWEEN :startDate AND :endDate
            """)
    BigDecimal sumByUserAndDateRange(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("""
            SELECT new com.jeevasync.expense.dto.CategorySpendResponse(e.category, SUM(e.amount), COUNT(e))
            FROM Expense e
            WHERE e.userId = :userId
              AND e.expenseDate BETWEEN :startDate AND :endDate
            GROUP BY e.category
            ORDER BY SUM(e.amount) DESC
            """)
    List<CategorySpendResponse> totalsByCategory(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query(value = """
            SELECT YEAR(expense_date) AS year,
                   MONTH(expense_date) AS month,
                   SUM(amount) AS totalSpent,
                   COUNT(*) AS expenseCount
            FROM expenses
            WHERE user_id = :userId
              AND expense_date BETWEEN :startDate AND :endDate
            GROUP BY YEAR(expense_date), MONTH(expense_date)
            ORDER BY YEAR(expense_date), MONTH(expense_date)
            """, nativeQuery = true)
    List<MonthlyExpenseAggregate> monthlyTotals(
            @Param("userId") Long userId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
