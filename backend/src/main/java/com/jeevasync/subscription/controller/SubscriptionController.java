package com.jeevasync.subscription.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jeevasync.security.CurrentUser;
import com.jeevasync.subscription.dto.SubscriptionRequest;
import com.jeevasync.subscription.dto.SubscriptionResponse;
import com.jeevasync.subscription.dto.SubscriptionStatsResponse;
import com.jeevasync.subscription.dto.SubscriptionStatusRequest;
import com.jeevasync.subscription.entity.SubscriptionStatus;
import com.jeevasync.subscription.service.SubscriptionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/subscriptions")
public class SubscriptionController {

    private final SubscriptionService service;

    public SubscriptionController(SubscriptionService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<SubscriptionResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SubscriptionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(CurrentUser.id(jwt), request));
    }

    @GetMapping
    public List<SubscriptionResponse> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) SubscriptionStatus status,
            @RequestParam(required = false) String search) {
        return service.list(CurrentUser.id(jwt), status, search);
    }

    @GetMapping("/upcoming")
    public List<SubscriptionResponse> upcoming(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "30") int days) {
        return service.upcoming(CurrentUser.id(jwt), days);
    }

    @GetMapping("/stats")
    public SubscriptionStatsResponse stats(@AuthenticationPrincipal Jwt jwt) {
        return service.stats(CurrentUser.id(jwt));
    }

    @GetMapping("/{id}")
    public SubscriptionResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    public SubscriptionResponse update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SubscriptionRequest request) {
        return service.update(CurrentUser.id(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(CurrentUser.id(jwt), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public SubscriptionResponse changeStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody SubscriptionStatusRequest request) {
        return service.changeStatus(CurrentUser.id(jwt), id, request.status());
    }
}
