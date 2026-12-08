package com.jeevasync.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

/**
 * Simple in-memory brute-force protection: after too many failed sign-ins for the same
 * email within a window, further attempts are rejected until the window passes.
 * (Single-instance only; fine for this project. See KNOWN_ISSUES.)
 */
@Service
public class LoginAttemptService {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);

    private final Map<String, Deque<Instant>> failures = new HashMap<>();

    public synchronized boolean isBlocked(String key) {
        Deque<Instant> recent = prune(key);
        return recent != null && recent.size() >= MAX_FAILURES;
    }

    public synchronized void recordFailure(String key) {
        failures.computeIfAbsent(key, k -> new ArrayDeque<>()).addLast(Instant.now());
        prune(key);
    }

    public synchronized void reset(String key) {
        failures.remove(key);
    }

    private Deque<Instant> prune(String key) {
        Deque<Instant> recent = failures.get(key);
        if (recent == null) {
            return null;
        }
        Instant cutoff = Instant.now().minus(WINDOW);
        while (!recent.isEmpty() && recent.peekFirst().isBefore(cutoff)) {
            recent.removeFirst();
        }
        if (recent.isEmpty()) {
            failures.remove(key);
            return null;
        }
        return recent;
    }
}
