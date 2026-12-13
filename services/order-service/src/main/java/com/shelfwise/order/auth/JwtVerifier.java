package com.shelfwise.order.auth;

import com.shelfwise.order.AppProperties;
import com.shelfwise.order.web.ApiException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import java.nio.charset.StandardCharsets;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Checks the login token (JWT) that user-service issued. We hold the same
 * JWT_SECRET, so we can verify the signature ourselves without calling
 * user-service on every request.
 */
@Component
public class JwtVerifier {

    public static final String ISSUER = "shelfwise-user-service";
    public static final String AUDIENCE = "shelfwise";

    private final JwtParser parser;

    @Autowired // two constructors: tell Spring to use this one
    public JwtVerifier(AppProperties props) {
        this(props.jwtSecret());
    }

    public JwtVerifier(String secret) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be set and at least 32 characters long");
        }
        this.parser = Jwts.parser()
                .verifyWith(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .requireIssuer(ISSUER)
                .requireAudience(AUDIENCE)
                .clockSkewSeconds(30)
                .build();
    }

    /**
     * @param authorizationHeader the raw "Authorization" header, e.g. "Bearer eyJhbGci..."
     * @return the logged-in user
     * @throws ApiException 401 if the header is missing or the token is invalid/expired
     */
    public AuthUser requireUser(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in first");
        }
        try {
            Claims claims = parser.parseSignedClaims(authorizationHeader.substring(7)).getPayload();
            return new AuthUser(
                    Long.parseLong(claims.getSubject()),
                    claims.get("email", String.class),
                    claims.get("name", String.class),
                    claims.get("role", String.class));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Your session is invalid or has expired. Please sign in again");
        }
    }

    /** Who is calling, taken from the verified token. */
    public record AuthUser(long id, String email, String name, String role) {
    }
}
