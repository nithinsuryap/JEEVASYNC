package com.jeevasync.exception;

import java.time.Instant;
import java.util.List;

/** The single JSON error shape returned by every failing endpoint. */
public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        List<FieldIssue> fieldErrors) {

    public record FieldIssue(String field, String message) {
    }
}
