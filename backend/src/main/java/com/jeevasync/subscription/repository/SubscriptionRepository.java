package com.jeevasync.subscription.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.jeevasync.expense.entity.ExpenseCategory;
import com.jeevasync.subscription.entity.Subscription;
import com.jeevasync.subscription.entity.SubscriptionStatus;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    @Query("""
            SELECT s FROM Subscription s
            WHERE s.userId = :userId
              AND (LOWER(s.name) LIKE :pattern ESCAPE '!'
                   OR LOWER(COALESCE(s.description, '')) LIKE :pattern ESCAPE '!')
            ORDER BY s.nextBillingDate ASC, s.name ASC
            """)
    List<Subscription> searchForGlobal(
            @Param("userId") Long userId,
            @Param("pattern") String pattern,
            Pageable pageable);

    @Query("""
            SELECT s FROM Subscription s
            WHERE s.userId = :userId
              AND (:status IS NULL OR s.status = :status)
              AND (:category IS NULL OR s.category = :category)
              AND (:search IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY s.nextBillingDate ASC, s.name ASC
            """)
    List<Subscription> findSubscriptions(
            @Param("userId") Long userId,
            @Param("status") SubscriptionStatus status,
            @Param("category") ExpenseCategory category,
            @Param("search") String search);

    Optional<Subscription> findByIdAndUserId(Long id, Long userId);

    List<Subscription> findAllByUserIdAndStatusAndNextBillingDateBetweenOrderByNextBillingDateAsc(
            Long userId, SubscriptionStatus status, LocalDate startDate, LocalDate endDate);

    List<Subscription> findAllByUserIdAndStatus(Long userId, SubscriptionStatus status);

    long countByUserIdAndStatus(Long userId, SubscriptionStatus status);
}
