package com.jeevasync.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailSendException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.jeevasync.auth.dto.ForgotPasswordRequest;
import com.jeevasync.auth.dto.ResetPasswordRequest;
import com.jeevasync.exception.ApiException;
import com.jeevasync.user.User;
import com.jeevasync.user.UserRepository;

class PasswordResetServiceTest {

    private UserRepository users;
    private PasswordResetTokenRepository tokens;
    private PasswordResetEmailSender emailSender;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        tokens = mock(PasswordResetTokenRepository.class);
        emailSender = mock(PasswordResetEmailSender.class);
        service = new PasswordResetService(users, tokens, encoder, emailSender, 30, "https://app.example.test");
    }

    @Test
    void requestSendsOneTimeTokenButPersistsOnlyItsHash() {
        User user = mock(User.class);
        when(user.isEnabled()).thenReturn(true);
        when(user.getId()).thenReturn(7L);
        when(user.getEmail()).thenReturn("person@example.test");
        when(users.findByEmail("person@example.test")).thenReturn(Optional.of(user));

        service.requestReset(new ForgotPasswordRequest(" Person@Example.Test "));

        org.mockito.ArgumentCaptor<PasswordResetToken> saved =
                org.mockito.ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokens).save(saved.capture());
        verify(tokens).deleteAllByUser_Id(7L);
        assertEquals(64, saved.getValue().getTokenHash().length());
        assertTrue(saved.getValue().getExpiresAt().isAfter(Instant.now()));
        org.mockito.ArgumentCaptor<String> link = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(emailSender).sendResetLink(org.mockito.ArgumentMatchers.eq("person@example.test"), link.capture());
        String rawToken = URI.create(link.getValue()).getRawQuery().substring("token=".length());
        assertNotEquals(rawToken, saved.getValue().getTokenHash());
    }

    @Test
    void unknownEmailReceivesTheSameSuccessfulNoOpAndNoEmail() {
        when(users.findByEmail("nobody@example.test")).thenReturn(Optional.empty());

        service.requestReset(new ForgotPasswordRequest("nobody@example.test"));

        verify(emailSender, never()).sendResetLink(anyString(), anyString());
        verify(tokens, never()).save(any());
    }

    @Test
    void mailFailureInvalidatesPersistedTokenWithoutLeakingAccountStatus() {
        User user = mock(User.class);
        when(user.isEnabled()).thenReturn(true);
        when(user.getId()).thenReturn(7L);
        when(user.getEmail()).thenReturn("person@example.test");
        when(users.findByEmail("person@example.test")).thenReturn(Optional.of(user));
        org.mockito.Mockito.doThrow(new MailSendException("offline"))
                .when(emailSender).sendResetLink(anyString(), anyString());

        service.requestReset(new ForgotPasswordRequest("person@example.test"));

        verify(tokens).delete(any(PasswordResetToken.class));
    }

    @Test
    void resetChangesPasswordIncrementsVersionAndConsumesAllResetTokens() {
        User user = mock(User.class);
        when(user.isEnabled()).thenReturn(true);
        when(user.getId()).thenReturn(7L);
        when(user.getTokenVersion()).thenReturn(4L);
        PasswordResetToken token = new PasswordResetToken("hashed", user, Instant.now().plusSeconds(60));
        when(tokens.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(token));

        service.resetPassword(new ResetPasswordRequest("raw-reset-token", "NewPass123"));

        org.mockito.ArgumentCaptor<String> passwordHash = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(user).setPasswordHash(passwordHash.capture());
        assertTrue(encoder.matches("NewPass123", passwordHash.getValue()));
        verify(user).incrementTokenVersion();
        verify(users).save(user);
        verify(tokens).deleteAllByUser_Id(7L);
    }

    @Test
    void expiredOrUnknownTokenCannotResetPassword() {
        PasswordResetToken expired =
                new PasswordResetToken("hashed", mock(User.class), Instant.now().minusSeconds(1));
        when(tokens.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(expired));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.resetPassword(new ResetPasswordRequest("raw-reset-token", "NewPass123")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("INVALID_OR_EXPIRED_RESET_TOKEN", ex.getCode());
        verify(users, never()).save(any());
    }

    @Test
    void expirationMustBePositive() {
        assertThrows(IllegalArgumentException.class,
                () -> new PasswordResetService(users, tokens, encoder, emailSender, 0, "https://app.example.test"));
    }

    @Test
    void resetFrontendUrlMustNotContainCredentialsOrQueryParameters() {
        assertThrows(IllegalArgumentException.class,
                () -> new PasswordResetService(users, tokens, encoder, emailSender, 30,
                        "https://user:password@app.example.test"));
        assertThrows(IllegalArgumentException.class,
                () -> new PasswordResetService(users, tokens, encoder, emailSender, 30,
                        "https://app.example.test/?token=existing"));
    }
}
