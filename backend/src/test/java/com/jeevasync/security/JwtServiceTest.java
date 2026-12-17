package com.jeevasync.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

class JwtServiceTest {

    private static SecretKey key(String secret) {
        return new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    private static JwtDecoder decoder(SecretKey key) {
        return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }

    private final SecretKey signingKey = key("unit-test-secret-that-is-long-enough-1234567890");

    private JwtService service(long minutes) {
        return new JwtService(new NimbusJwtEncoder(new ImmutableSecret<>(signingKey)), minutes);
    }

    @Test
    void issuedTokenCarriesUserIdAndExpiry() {
        JwtService.IssuedToken token = service(60).issue(42L, 3L);

        Jwt jwt = decoder(signingKey).decode(token.value());

        assertEquals("42", jwt.getSubject());
        assertEquals(3L, ((Number) jwt.getClaim("ver")).longValue());
        assertEquals(3600L, token.expiresInSeconds());
        assertTrue(jwt.getExpiresAt().isAfter(Instant.now()));
    }

    @Test
    void expirationMustBePositiveAndRepresentable() {
        assertThrows(IllegalArgumentException.class, () -> service(0));
        assertThrows(IllegalArgumentException.class, () -> service(-1));
        assertThrows(IllegalArgumentException.class, () -> service(Long.MAX_VALUE));
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        String token = service(60).issue(1L, 0L).value();
        JwtDecoder otherDecoder = decoder(key("a-completely-different-secret-value-9876543210"));

        assertThrows(JwtException.class, () -> otherDecoder.decode(token));
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = service(60).issue(1L, 0L).value();
        String tampered = token.substring(0, token.length() - 3) + (token.endsWith("AAA") ? "BBB" : "AAA");

        assertThrows(JwtException.class, () -> decoder(signingKey).decode(tampered));
    }
}
