package com.learnhub.auth.dto;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresInMs,
        UserSummaryDto user
) {
    public static AuthResponse of(String accessToken, String refreshToken, long expiresInMs, UserSummaryDto user) {
        return new AuthResponse(accessToken, refreshToken, "Bearer", expiresInMs, user);
    }
}
