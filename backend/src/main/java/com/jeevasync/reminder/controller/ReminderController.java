package com.jeevasync.reminder.controller;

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

import com.jeevasync.reminder.dto.ReminderRequest;
import com.jeevasync.reminder.dto.ReminderResponse;
import com.jeevasync.reminder.dto.ReminderStatsResponse;
import com.jeevasync.reminder.entity.ReminderStatus;
import com.jeevasync.reminder.service.ReminderService;
import com.jeevasync.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/reminders")
public class ReminderController {

    private final ReminderService service;

    public ReminderController(ReminderService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<ReminderResponse> create(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ReminderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(CurrentUser.id(jwt), request));
    }

    @GetMapping
    public List<ReminderResponse> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) ReminderStatus status,
            @RequestParam(required = false) String search) {
        return service.list(CurrentUser.id(jwt), status, search);
    }

    @GetMapping("/upcoming")
    public List<ReminderResponse> upcoming(@AuthenticationPrincipal Jwt jwt) {
        return service.upcoming(CurrentUser.id(jwt));
    }

    @GetMapping("/overdue")
    public List<ReminderResponse> overdue(@AuthenticationPrincipal Jwt jwt) {
        return service.overdue(CurrentUser.id(jwt));
    }

    @GetMapping("/stats")
    public ReminderStatsResponse stats(@AuthenticationPrincipal Jwt jwt) {
        return service.stats(CurrentUser.id(jwt));
    }

    @GetMapping("/{id}")
    public ReminderResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.get(CurrentUser.id(jwt), id);
    }

    @PutMapping("/{id}")
    public ReminderResponse update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody ReminderRequest request) {
        return service.update(CurrentUser.id(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        service.delete(CurrentUser.id(jwt), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/complete")
    public ReminderResponse complete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.complete(CurrentUser.id(jwt), id);
    }

    @PatchMapping("/{id}/dismiss")
    public ReminderResponse dismiss(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.dismiss(CurrentUser.id(jwt), id);
    }
}
