package com.jeevasync.security;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

import com.jeevasync.user.User;
import com.jeevasync.user.UserRepository;

public class UserAccountTokenValidator implements OAuth2TokenValidator<Jwt> {

    private static final OAuth2Error INVALID_TOKEN =
            new OAuth2Error("invalid_token", "The token is no longer valid.", null);

    private final UserRepository userRepository;

    public UserAccountTokenValidator(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        Long userId;
        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException | NullPointerException ex) {
            return OAuth2TokenValidatorResult.failure(INVALID_TOKEN);
        }

        Object versionClaim = jwt.getClaims().get("ver");
        if (!(versionClaim instanceof Number version)
                || version.doubleValue() != version.longValue()) {
            return OAuth2TokenValidatorResult.failure(INVALID_TOKEN);
        }

        return userRepository.findById(userId)
                .filter(User::isEnabled)
                .filter(user -> user.getTokenVersion() == version.longValue())
                .map(user -> OAuth2TokenValidatorResult.success())
                .orElseGet(() -> OAuth2TokenValidatorResult.failure(INVALID_TOKEN));
    }
}
