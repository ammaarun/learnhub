package com.learnhub.auth;

import com.learnhub.user.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final String CLAIM_TYPE = "typ";
    private static final String CLAIM_ROLES = "roles";
    private static final String CLAIM_VERSION = "ver";

    private final Environment environment;
    private final String configuredSecret;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;
    private SecretKey signingKey;

    public JwtService(
            Environment environment,
            @Value("${learnhub.jwt.secret:}") String configuredSecret,
            @Value("${learnhub.jwt.expiration-ms:86400000}") long accessExpirationMs,
            @Value("${learnhub.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        this.environment = environment;
        this.configuredSecret = configuredSecret;
        this.accessExpirationMs = accessExpirationMs;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    @PostConstruct
    void initKey() {
        byte[] keyBytes;
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            try {
                keyBytes = Base64.getDecoder().decode(configuredSecret.trim());
            } catch (IllegalArgumentException ex) {
                keyBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
            }
            if (keyBytes.length < 32) {
                throw new IllegalStateException("JWT_SECRET must be at least 32 bytes (256 bits).");
            }
        } else if (List.of(environment.getActiveProfiles()).contains("prod")) {
            throw new IllegalStateException("JWT_SECRET must be configured when running in prod profile.");
        } else {
            keyBytes = new byte[32];
            new SecureRandom().nextBytes(keyBytes);
            log.warn("JWT_SECRET not set; generated an ephemeral in-memory signing key for non-prod use.");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        List<String> roles = user.getRoles().stream()
                .map(role -> role.getName().name())
                .toList();

        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim(CLAIM_ROLES, roles)
                .claim(CLAIM_TYPE, "access")
                .claim(CLAIM_VERSION, user.getTokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(accessExpirationMs)))
                .signWith(signingKey)
                .compact();
    }

    public String generateRefreshToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim(CLAIM_TYPE, "refresh")
                .claim(CLAIM_VERSION, user.getTokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(refreshExpirationMs)))
                .signWith(signingKey)
                .compact();
    }

    public UUID extractUserId(String token) {
        return UUID.fromString(parseClaims(token).getSubject());
    }

    /**
     * Returns the token version claim, treating legacy tokens without {@code ver} as version 0.
     */
    public int extractTokenVersion(String token) {
        Integer version = parseClaims(token).get(CLAIM_VERSION, Integer.class);
        return version == null ? 0 : version;
    }

    public boolean isValidAccessToken(String token) {
        return isValidTokenOfType(token, "access");
    }

    public boolean isValidRefreshToken(String token) {
        return isValidTokenOfType(token, "refresh");
    }

    public long getAccessExpirationMs() {
        return accessExpirationMs;
    }

    private boolean isValidTokenOfType(String token, String expectedType) {
        try {
            Claims claims = parseClaims(token);
            return expectedType.equals(claims.get(CLAIM_TYPE, String.class));
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
