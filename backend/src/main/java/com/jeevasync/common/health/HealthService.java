package com.jeevasync.common.health;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

/**
 * Business logic for the health check: asks MySQL a trivial question to prove
 * the backend can really reach the database.
 */
@Service
public class HealthService {

    private final JdbcTemplate jdbcTemplate;

    public HealthService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> check() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("service", "jeevasync-backend");
        result.put("timestamp", Instant.now().toString());
        try {
            Integer one = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            boolean up = Integer.valueOf(1).equals(one);
            result.put("database", up ? "UP" : "DOWN");
            result.put("status", up ? "UP" : "DEGRADED");
        } catch (Exception e) {
            // Do not leak connection details or stack traces to the client.
            result.put("database", "DOWN");
            result.put("status", "DEGRADED");
        }
        return result;
    }
}
