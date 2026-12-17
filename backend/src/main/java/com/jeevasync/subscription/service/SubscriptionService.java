package com.jeevasync.subscription.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.subscription.dto.SubscriptionRequest;
import com.jeevasync.subscription.dto.SubscriptionResponse;
import com.jeevasync.subscription.dto.SubscriptionStatsResponse;
import com.jeevasync.subscription.entity.BillingCycle;
import com.jeevasync.subscription.entity.Subscription;
import com.jeevasync.subscription.entity.SubscriptionStatus;
import com.jeevasync.subscription.repository.SubscriptionRepository;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;

@Service
public class SubscriptionService {

    private final SubscriptionRepository repository;
    private final UserProfileRepository profileRepository;
    private final Clock clock;

    public SubscriptionService(
            SubscriptionRepository repository,
            UserProfileRepository profileRepository,
            Clock clock) {
        this.repository = repository;
        this.profileRepository = profileRepository;
        this.clock = clock;
    }

    @Transactional
    public SubscriptionResponse create(Long userId, SubscriptionRequest request) {
        Subscription subscription = new Subscription();
        subscription.setUserId(userId);
        apply(subscription, request);
        return toResponse(repository.save(subscription));
    }

    @Transactional(readOnly = true)
    public List<SubscriptionResponse> list(
            Long userId, SubscriptionStatus status, String search) {
        validateSearch(search);
        String query = search == null || search.isBlank() ? null : search.trim();
        return repository.findSubscriptions(userId, status, null, query)
                .stream()
                .map(SubscriptionService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SubscriptionResponse get(Long userId, Long subscriptionId) {
        return toResponse(findOwned(userId, subscriptionId));
    }

    @Transactional
    public SubscriptionResponse update(Long userId, Long subscriptionId, SubscriptionRequest request) {
        Subscription subscription = findOwned(userId, subscriptionId);
        apply(subscription, request);
        return toResponse(repository.save(subscription));
    }

    @Transactional
    public void delete(Long userId, Long subscriptionId) {
        repository.delete(findOwned(userId, subscriptionId));
    }

    @Transactional
    public SubscriptionResponse changeStatus(
            Long userId, Long subscriptionId, SubscriptionStatus status) {
        Subscription subscription = findOwned(userId, subscriptionId);
        subscription.setStatus(status);
        return toResponse(repository.save(subscription));
    }

    @Transactional(readOnly = true)
    public List<SubscriptionResponse> upcoming(Long userId, int days) {
        if (days < 1 || days > 90) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Renewal range must be between 1 and 90 days.");
        }
        LocalDate today = LocalDate.now(clock.withZone(profileZone(userId)));
        return repository.findAllByUserIdAndStatusAndNextBillingDateBetweenOrderByNextBillingDateAsc(
                        userId, SubscriptionStatus.ACTIVE, today, today.plusDays(days))
                .stream()
                .map(SubscriptionService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SubscriptionStatsResponse stats(Long userId) {
        List<Subscription> active = repository.findAllByUserIdAndStatus(userId, SubscriptionStatus.ACTIVE);
        BigDecimal monthlyCost = active.stream()
                .map(subscription -> monthlyEquivalent(
                        subscription.getAmount(), subscription.getBillingCycle()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        LocalDate today = LocalDate.now(clock.withZone(profileZone(userId)));
        long renewals7 = repository
                .findAllByUserIdAndStatusAndNextBillingDateBetweenOrderByNextBillingDateAsc(
                        userId, SubscriptionStatus.ACTIVE, today, today.plusDays(7))
                .size();
        long renewals30 = repository
                .findAllByUserIdAndStatusAndNextBillingDateBetweenOrderByNextBillingDateAsc(
                        userId, SubscriptionStatus.ACTIVE, today, today.plusDays(30))
                .size();
        return new SubscriptionStatsResponse(
                active.size(), monthlyCost.setScale(2, RoundingMode.HALF_UP), renewals7, renewals30);
    }

    private Subscription findOwned(Long userId, Long subscriptionId) {
        return repository.findByIdAndUserId(subscriptionId, userId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "SUBSCRIPTION_NOT_FOUND", "Subscription not found."));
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

    private static BigDecimal monthlyEquivalent(BigDecimal amount, BillingCycle cycle) {
        return switch (cycle) {
            case WEEKLY -> amount.multiply(BigDecimal.valueOf(52))
                    .divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
            case MONTHLY -> amount.setScale(2, RoundingMode.HALF_UP);
            case QUARTERLY -> amount.divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);
            case YEARLY -> amount.divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
        };
    }

    private static SubscriptionResponse toResponse(Subscription subscription) {
        return new SubscriptionResponse(
                subscription.getId(),
                subscription.getName(),
                subscription.getAmount(),
                monthlyEquivalent(subscription.getAmount(), subscription.getBillingCycle()),
                subscription.getBillingCycle(),
                subscription.getNextBillingDate(),
                subscription.getCategory(),
                subscription.getPaymentMethod(),
                subscription.getStatus(),
                subscription.getDescription(),
                subscription.getCreatedAt(),
                subscription.getUpdatedAt());
    }

    private static void validateSearch(String search) {
        if (search != null && search.length() > 150) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                    "Search must be 150 characters or fewer.");
        }
    }

    private static void apply(Subscription subscription, SubscriptionRequest request) {
        subscription.setName(request.name().trim());
        subscription.setAmount(request.amount());
        subscription.setBillingCycle(request.billingCycle());
        subscription.setNextBillingDate(request.nextBillingDate());
        subscription.setCategory(request.category());
        subscription.setPaymentMethod(request.paymentMethod());
        subscription.setStatus(request.status());
        subscription.setDescription(request.description());
    }
}
