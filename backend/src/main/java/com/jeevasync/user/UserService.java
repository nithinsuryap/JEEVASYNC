package com.jeevasync.user;

import java.time.ZoneId;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jeevasync.exception.ApiException;
import com.jeevasync.user.dto.ChangePasswordRequest;
import com.jeevasync.user.dto.DeleteAccountRequest;
import com.jeevasync.user.dto.UpdateProfileRequest;
import com.jeevasync.user.dto.UserResponse;

/**
 * Profile and account operations. Every method takes the user id from the
 * authenticated token (never from the request body) so users can only touch their own data.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository,
                       UserProfileRepository profileRepository,
                       PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public UserResponse getMe(Long userId) {
        return UserResponse.from(loadUser(userId), loadProfile(userId));
    }

    @Transactional
    public UserResponse updateMe(Long userId, UpdateProfileRequest request) {
        if (!ZoneId.getAvailableZoneIds().contains(request.timezone())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TIMEZONE", "Unknown timezone.");
        }
        User user = loadUser(userId);
        UserProfile profile = loadProfile(userId);
        profile.setFullName(request.fullName().trim());
        profile.setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
        profile.setTimezone(request.timezone());
        profile.setCurrency(request.currency());
        profile.setTheme(request.theme());
        profileRepository.save(profile);
        return UserResponse.from(user, profile);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = loadUser(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CURRENT_PASSWORD_INCORRECT",
                    "Your current password is incorrect.");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_UNCHANGED",
                    "Your new password must be different from the current one.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.incrementTokenVersion();
        userRepository.save(user);
    }

    /** Deletes the account. The profile (and later all personal data) is removed by ON DELETE CASCADE. */
    @Transactional
    public void deleteAccount(Long userId, DeleteAccountRequest request) {
        User user = loadUser(userId);
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_INCORRECT",
                    "The password you entered is incorrect.");
        }
        userRepository.delete(user);
    }

    private User loadUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED",
                        "Your session is no longer valid. Please sign in again."));
    }

    private UserProfile loadProfile(Long userId) {
        return profileRepository.findByUser_Id(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PROFILE_NOT_FOUND", "Profile not found."));
    }
}
