package com.shelfwise.order.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.shelfwise.order.web.ApiException;
import io.jsonwebtoken.Jwts;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class JwtVerifierTest {

    private static final String SECRET = "order-test-secret-that-is-long-enough-123";
    private final JwtVerifier verifier = new JwtVerifier(SECRET);

    /** Builds a token the same way user-service does. */
    private static String token(String secret, String issuer, Instant expires) {
        return Jwts.builder()
                .subject("42")
                .issuer(issuer)
                .audience().add(JwtVerifier.AUDIENCE).and()
                .claim("email", "ada@example.com")
                .claim("name", "Ada Lovelace")
                .claim("role", "customer")
                .expiration(Date.from(expires))
                .signWith(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .compact();
    }

    @Test
    void validTokenGivesTheUser() {
        var user = verifier.requireUser("Bearer " + token(SECRET, JwtVerifier.ISSUER, Instant.now().plusSeconds(600)));
        assertEquals(42, user.id());
        assertEquals("Ada Lovelace", user.name());
    }

    @Test
    void missingHeaderIsUnauthorized() {
        var e = assertThrows(ApiException.class, () -> verifier.requireUser(null));
        assertEquals(HttpStatus.UNAUTHORIZED, e.getStatus());
    }

    @Test
    void wrongSecretIsUnauthorized() {
        String forged = token("some-other-secret-that-is-long-enough-000", JwtVerifier.ISSUER, Instant.now().plusSeconds(600));
        assertThrows(ApiException.class, () -> verifier.requireUser("Bearer " + forged));
    }

    @Test
    void expiredTokenIsUnauthorized() {
        String expired = token(SECRET, JwtVerifier.ISSUER, Instant.now().minusSeconds(3600));
        assertThrows(ApiException.class, () -> verifier.requireUser("Bearer " + expired));
    }

    @Test
    void wrongIssuerIsUnauthorized() {
        String other = token(SECRET, "someone-else", Instant.now().plusSeconds(600));
        assertThrows(ApiException.class, () -> verifier.requireUser("Bearer " + other));
    }
}
