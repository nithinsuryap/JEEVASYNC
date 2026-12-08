package com.jeevasync.dashboard;

import java.time.Instant;

import org.springframework.stereotype.Service;

import com.jeevasync.dashboard.dto.DashboardSummary;
import com.jeevasync.user.UserService;
import com.jeevasync.user.dto.UserResponse;

/** Builds the dashboard summary. Module counts stay null until their phases are implemented. */
@Service
public class DashboardService {

    private final UserService userService;

    public DashboardService(UserService userService) {
        this.userService = userService;
    }

    public DashboardSummary summaryFor(Long userId) {
        UserResponse me = userService.getMe(userId);
        return new DashboardSummary(me.fullName(), me.currency(), Instant.now(), null, null, null, null);
    }
}
