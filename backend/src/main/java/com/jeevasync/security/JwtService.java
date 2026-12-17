package com.jeevasync.security;

import java.time.Duration;
import java.time.DateTimeException;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    public record IssuedToken(String value, long expiresInSeconds) {
    }

    private final JwtEncoder encoder;
    private final Duration lifetime;

    public JwtService(JwtEncoder encoder, @Value("${app.jwt.expiration-minutes}") long expirationMinutes) {
        this.encoder = encoder;
        if (expirationMinutes <= 0) {
            throw new IllegalArgumentException("JWT expiration minutes must be greater than zero.");
        }
        try {
            this.lifetime = Duration.ofMinutes(expirationMinutes);
            Instant.now().plus(lifetime);
        } catch (ArithmeticException | DateTimeException ex) {
            throw new IllegalArgumentException("JWT expiration minutes are outside the supported range.", ex);
        }
    }

    /** Issues a short-lived access token whose subject is the user id. No personal data is placed in it. */
    public IssuedToken issue(Long userId, long tokenVersion) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(userId))
                .claim("ver", tokenVersion)
                .issuedAt(now)
                .expiresAt(now.plus(lifetime))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedToken(token, lifetime.toSeconds());
    }
}
