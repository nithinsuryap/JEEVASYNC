package com.jeevasync.budget.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.budget.entity.MonthlyBudget;

public interface BudgetRepository extends JpaRepository<MonthlyBudget, Long> {

    @Query(value = """
            SELECT b.*
            FROM monthly_budgets b
            WHERE b.user_id = :userId
              AND (
                    CONCAT(b.budget_year, '-', LPAD(b.budget_month, 2, '0')) LIKE :pattern ESCAPE '!'
                    OR CAST(b.budget_year AS CHAR) LIKE :pattern ESCAPE '!'
                    OR CAST(b.budget_month AS CHAR) LIKE :pattern ESCAPE '!'
                    OR CAST(b.amount AS CHAR) LIKE :pattern ESCAPE '!'
              )
            ORDER BY b.budget_year DESC, b.budget_month DESC
            """, nativeQuery = true)
    List<MonthlyBudget> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    List<MonthlyBudget> findAllByUserIdOrderByYearDescMonthDesc(Long userId);

    Optional<MonthlyBudget> findByIdAndUserId(Long id, Long userId);

    Optional<MonthlyBudget> findByUserIdAndYearAndMonth(Long userId, int year, int month);
}
