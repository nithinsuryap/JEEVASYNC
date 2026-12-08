package com.jeevasync.dashboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import com.jeevasync.dashboard.dto.DashboardSummary;
import com.jeevasync.user.UserService;
import com.jeevasync.user.dto.UserResponse;

class DashboardServiceTest {

    @Test
    void summaryUsesTheUsersProfileAndLeavesUnbuiltModulesNull() {
        UserService users = mock(UserService.class);
        when(users.getMe(7L)).thenReturn(new UserResponse(
                7L, "a@b.com", "Asha Rao", null, "Asia/Kolkata", "INR", "light", Instant.now()));

        DashboardSummary s = new DashboardService(users).summaryFor(7L);

        assertEquals("Asha Rao", s.fullName());
        assertEquals("INR", s.currency());
        assertNotNull(s.generatedAt());
        assertNull(s.totalDocuments());
        assertNull(s.pendingTasks());
        assertNull(s.upcomingReminders());
        assertNull(s.monthlyExpenses());
        verify(users).getMe(7L);
    }
}
