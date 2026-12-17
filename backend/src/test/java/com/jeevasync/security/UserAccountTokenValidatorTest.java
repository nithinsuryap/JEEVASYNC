package com.jeevasync.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;

import com.jeevasync.user.User;
import com.jeevasync.user.UserRepository;

class UserAccountTokenValidatorTest {

    private final UserRepository users = mock(UserRepository.class);
    private final UserAccountTokenValidator validator = new UserAccountTokenValidator(users);

    private Jwt token(String subject, Object version) {
        return Jwt.withTokenValue("value")
                .header("alg", "HS256")
                .subject(subject)
                .claim("ver", version)
                .issuedAt(Instant.now())
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
    }

    @Test
    void acceptsTokenOnlyForEnabledUserAtCurrentVersion() {
        User user = mock(User.class);
        when(user.isEnabled()).thenReturn(true);
        when(user.getTokenVersion()).thenReturn(2L);
        when(users.findById(7L)).thenReturn(Optional.of(user));

        assertFalse(validator.validate(token("7", 2L)).hasErrors());
        assertTrue(validator.validate(token("7", 1L)).hasErrors());
    }

    @Test
    void rejectsMissingDisabledAndInvalidVersionAccounts() {
        User disabled = mock(User.class);
        when(disabled.isEnabled()).thenReturn(false);
        when(disabled.getTokenVersion()).thenReturn(0L);
        when(users.findById(8L)).thenReturn(Optional.of(disabled));

        assertTrue(validator.validate(token("8", 0L)).hasErrors());
        assertTrue(validator.validate(token("9", 0L)).hasErrors());
        assertTrue(validator.validate(token("not-a-user-id", 0L)).hasErrors());
        assertTrue(validator.validate(token("8", 0.5)).hasErrors());
    }
}
