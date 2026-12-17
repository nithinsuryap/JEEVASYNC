package com.jeevasync.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.jeevasync.auth.dto.AuthResponse;
import com.jeevasync.auth.dto.LoginRequest;
import com.jeevasync.auth.dto.RegisterRequest;
import com.jeevasync.exception.ApiException;
import com.jeevasync.security.JwtService;
import com.jeevasync.user.User;
import com.jeevasync.user.UserProfile;
import com.jeevasync.user.UserProfileRepository;
import com.jeevasync.user.UserRepository;
import com.jeevasync.user.dto.UserResponse;

class AuthServiceTest {

    private UserRepository users;
    private UserProfileRepository profiles;
    private JwtService jwtService;
    private LoginAttemptService attempts;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4); // low cost = fast tests
    private AuthService service;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        profiles = mock(UserProfileRepository.class);
        jwtService = mock(JwtService.class);
        attempts = new LoginAttemptService();
        service = new AuthService(users, profiles, encoder, jwtService, attempts);
    }

    private User storedUser(String email, String rawPassword) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(rawPassword));
        return user;
    }

    @Test
    void registerHashesPasswordAndNormalizesEmail() {
        when(users.existsByEmail("nithin@example.com")).thenReturn(false);

        UserResponse response = service.register(new RegisterRequest("  Nithin S  ", "  Nithin@Example.COM ", "Secret123"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(saved.capture());
        assertEquals("nithin@example.com", saved.getValue().getEmail());
        assertNotEquals("Secret123", saved.getValue().getPasswordHash());
        assertTrue(encoder.matches("Secret123", saved.getValue().getPasswordHash()));
        assertEquals("Nithin S", response.fullName());
        assertEquals("nithin@example.com", response.email());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(users.existsByEmail("a@b.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class,
                () -> service.register(new RegisterRequest("A B", "a@b.com", "Secret123")));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void loginSucceedsWithCorrectPassword() {
        User user = storedUser("a@b.com", "Secret123");
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));
        when(profiles.findByUser_Id(any())).thenReturn(Optional.of(new UserProfile(user, "A B")));
        when(jwtService.issue(any(), anyLong())).thenReturn(new JwtService.IssuedToken("token-value", 3600));

        AuthResponse response = service.login(new LoginRequest("A@B.com", "Secret123"));

        assertEquals("token-value", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals("a@b.com", response.user().email());
    }

    @Test
    void loginWithWrongPasswordGivesGenericError() {
        User user = storedUser("a@b.com", "Secret123");
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));

        ApiException wrongPassword = assertThrows(ApiException.class,
                () -> service.login(new LoginRequest("a@b.com", "WrongPass1")));

        when(users.findByEmail("nobody@b.com")).thenReturn(Optional.empty());
        ApiException unknownEmail = assertThrows(ApiException.class,
                () -> service.login(new LoginRequest("nobody@b.com", "WrongPass1")));

        assertEquals(HttpStatus.UNAUTHORIZED, wrongPassword.getStatus());
        // Same message either way, so attackers cannot discover which emails are registered.
        assertEquals(wrongPassword.getMessage(), unknownEmail.getMessage());
        verify(jwtService, never()).issue(any(), anyLong());
    }

    @Test
    void loginIsBlockedAfterTooManyFailures() {
        User user = storedUser("a@b.com", "Secret123");
        when(users.findByEmail(anyString())).thenReturn(Optional.of(user));

        for (int i = 0; i < LoginAttemptService.MAX_FAILURES; i++) {
            assertThrows(ApiException.class, () -> service.login(new LoginRequest("a@b.com", "WrongPass1")));
        }

        // Even the correct password is refused while blocked.
        ApiException blocked = assertThrows(ApiException.class,
                () -> service.login(new LoginRequest("a@b.com", "Secret123")));
        assertEquals(HttpStatus.TOO_MANY_REQUESTS, blocked.getStatus());
    }

    @Test
    void disabledAccountCannotLogIn() {
        User user = storedUser("a@b.com", "Secret123");
        user.setEnabled(false);
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.login(new LoginRequest("a@b.com", "Secret123")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }
}
