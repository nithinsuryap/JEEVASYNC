package com.jeevasync.auth;

import java.net.URI;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.DateTimeException;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import com.jeevasync.auth.dto.ForgotPasswordRequest;
import com.jeevasync.auth.dto.ResetPasswordRequest;
import com.jeevasync.exception.ApiException;
import com.jeevasync.user.User;
import com.jeevasync.user.UserRepository;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String INVALID_TOKEN_CODE = "INVALID_OR_EXPIRED_RESET_TOKEN";
    private static final String INVALID_TOKEN_MESSAGE = "The reset link is invalid or has expired.";

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetEmailSender emailSender;
    private final Duration tokenLifetime;
    private final String frontendUrl;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            PasswordResetEmailSender emailSender,
            @Value("${app.password-reset.expiration-minutes}") long expirationMinutes,
            @Value("${app.password-reset.frontend-url}") String frontendUrl) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailSender = emailSender;
        if (expirationMinutes <= 0) {
            throw new IllegalArgumentException("Password reset expiration minutes must be greater than zero.");
        }
        try {
            this.tokenLifetime = Duration.ofMinutes(expirationMinutes);
            Instant.now().plus(tokenLifetime);
        } catch (ArithmeticException | DateTimeException ex) {
            throw new IllegalArgumentException(
                    "Password reset expiration minutes are outside the supported range.", ex);
        }
        this.frontendUrl = validateFrontendUrl(frontendUrl);
    }

    @Transactional
    public void requestReset(ForgotPasswordRequest request) {
        tokenRepository.deleteAllByExpiresAtBefore(Instant.now());
        userRepository.findByEmail(request.email().trim().toLowerCase(Locale.ROOT))
                .filter(User::isEnabled)
                .ifPresent(user -> sendResetToken(user));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String tokenHash = hashToken(request.token());
        PasswordResetToken token = tokenRepository.findByTokenHashForUpdate(tokenHash)
                .orElseThrow(PasswordResetService::invalidToken);
        if (!token.getExpiresAt().isAfter(Instant.now()) || !token.getUser().isEnabled()) {
            throw invalidToken();
        }

        User user = token.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.incrementTokenVersion();
        userRepository.save(user);
        tokenRepository.deleteAllByUser_Id(user.getId());
    }

    private void sendResetToken(User user) {
        byte[] randomBytes = new byte[32];
        RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        PasswordResetToken token = new PasswordResetToken(
                hashToken(rawToken), user, Instant.now().plus(tokenLifetime));
        tokenRepository.deleteAllByUser_Id(user.getId());
        tokenRepository.save(token);

        String resetUrl = UriComponentsBuilder.fromUriString(frontendUrl)
                .path("/reset-password")
                .queryParam("token", rawToken)
                .build()
                .encode()
                .toUriString();
        try {
            emailSender.sendResetLink(user.getEmail(), resetUrl);
        } catch (MailException ex) {
            tokenRepository.delete(token);
            log.error("Password reset email delivery failed ({}); the newly issued reset token was invalidated.",
                    ex.getClass().getSimpleName());
        }
    }

    private static String hashToken(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable.", ex);
        }
    }

    private static String validateFrontendUrl(String url) {
        URI uri = URI.create(url);
        if (!("http".equals(uri.getScheme()) || "https".equals(uri.getScheme()))
                || uri.getHost() == null || uri.getRawUserInfo() != null
                || uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new IllegalArgumentException(
                    "Password reset frontend URL must be an absolute HTTP(S) URL without query or fragment.");
        }
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private static ApiException invalidToken() {
        return new ApiException(HttpStatus.BAD_REQUEST, INVALID_TOKEN_CODE, INVALID_TOKEN_MESSAGE);
    }
}
