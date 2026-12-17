package com.jeevasync.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.jeevasync.exception.ApiException;
import com.jeevasync.user.dto.ChangePasswordRequest;
import com.jeevasync.user.dto.DeleteAccountRequest;
import com.jeevasync.user.dto.UpdateProfileRequest;
import com.jeevasync.user.dto.UserResponse;

class UserServiceTest {

    private static final Long USER_ID = 7L;

    private UserRepository users;
    private UserProfileRepository profiles;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private UserService service;
    private User user;
    private UserProfile profile;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        profiles = mock(UserProfileRepository.class);
        service = new UserService(users, profiles, encoder);

        user = new User();
        user.setEmail("a@b.com");
        user.setPasswordHash(encoder.encode("OldPass123"));
        profile = new UserProfile(user, "Old Name");

        when(users.findById(USER_ID)).thenReturn(Optional.of(user));
        when(profiles.findByUser_Id(USER_ID)).thenReturn(Optional.of(profile));
    }

    @Test
    void responseNeverContainsPasswordHash() {
        UserResponse response = service.getMe(USER_ID);

        assertEquals("a@b.com", response.email());
        assertTrue(!response.toString().contains(user.getPasswordHash()));
    }

    @Test
    void unknownUserIsTreatedAsUnauthenticated() {
        when(users.findById(99L)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> service.getMe(99L));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void updateProfileSavesTrimmedValues() {
        UserResponse response = service.updateMe(USER_ID,
                new UpdateProfileRequest("  New Name ", "  ", "Asia/Kolkata", "INR", "dark"));

        assertEquals("New Name", response.fullName());
        assertNull(response.phone());
        assertEquals("dark", response.theme());
        verify(profiles).save(profile);
    }

    @Test
    void updateProfileRejectsUnknownTimezone() {
        ApiException ex = assertThrows(ApiException.class, () -> service.updateMe(USER_ID,
                new UpdateProfileRequest("New Name", null, "Mars/Olympus", "INR", "light")));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        verify(profiles, never()).save(profile);
    }

    @Test
    void changePasswordRequiresCorrectCurrentPassword() {
        ApiException ex = assertThrows(ApiException.class,
                () -> service.changePassword(USER_ID, new ChangePasswordRequest("WrongPass1", "NewPass123")));

        assertEquals("CURRENT_PASSWORD_INCORRECT", ex.getCode());
        verify(users, never()).save(user);
    }

    @Test
    void changePasswordStoresNewHash() {
        service.changePassword(USER_ID, new ChangePasswordRequest("OldPass123", "NewPass123"));

        assertTrue(encoder.matches("NewPass123", user.getPasswordHash()));
        assertEquals(1L, user.getTokenVersion());
        verify(users).save(user);
    }

    @Test
    void changePasswordRejectsSamePassword() {
        ApiException ex = assertThrows(ApiException.class,
                () -> service.changePassword(USER_ID, new ChangePasswordRequest("OldPass123", "OldPass123")));

        assertEquals("PASSWORD_UNCHANGED", ex.getCode());
    }

    @Test
    void deleteAccountNeedsCorrectPassword() {
        assertThrows(ApiException.class, () -> service.deleteAccount(USER_ID, new DeleteAccountRequest("nope")));
        verify(users, never()).delete(user);

        service.deleteAccount(USER_ID, new DeleteAccountRequest("OldPass123"));
        verify(users).delete(user);
    }
}
