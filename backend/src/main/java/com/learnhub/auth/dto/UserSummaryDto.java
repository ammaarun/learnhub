package com.learnhub.auth.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record UserSummaryDto(
        UUID id,
        String email,
        String fullName,
        String bio,
        String avatarUrl,
        boolean active,
        List<String> roles,
        Instant createdAt
) {
}
