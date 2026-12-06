package com.jeevasync.common.health;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;

class HealthServiceTest {

    @Test
    void reportsUpWhenDatabaseAnswers() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Integer.class))).thenReturn(1);

        Map<String, Object> result = new HealthService(jdbc).check();

        assertEquals("UP", result.get("status"));
        assertEquals("UP", result.get("database"));
    }

    @Test
    void reportsDegradedWithoutLeakingDetailsWhenDatabaseFails() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        when(jdbc.queryForObject(anyString(), eq(Integer.class)))
                .thenThrow(new DataAccessResourceFailureException("secret connection detail"));

        Map<String, Object> result = new HealthService(jdbc).check();

        assertEquals("DEGRADED", result.get("status"));
        assertEquals("DOWN", result.get("database"));
        assertEquals(false, result.toString().contains("secret connection detail"));
    }
}
