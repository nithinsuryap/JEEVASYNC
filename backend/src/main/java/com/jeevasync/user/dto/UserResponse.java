package com.jeevasync.user.dto;

import java.time.Instant;

import com.jeevasync.user.User;
import com.jeevasync.user.UserProfile;

/** Safe view of a user. Never contains the password hash. */
public record UserResponse(
        Long id,
        String email,
        String fullName,
        String phone,
        String timezone,
        String currency,
        String theme,
        Instant createdAt) {

    public static UserResponse from(User user, UserProfile profile) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                profile.getFullName(),
                profile.getPhone(),
                profile.getTimezone(),
                profile.getCurrency(),
                profile.getTheme(),
                user.getCreatedAt());
    }
}
