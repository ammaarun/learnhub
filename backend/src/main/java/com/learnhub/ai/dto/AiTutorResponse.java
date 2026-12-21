package com.learnhub.ai.dto;

import java.time.Instant;

public record AiTutorResponse(
        String reply,
        boolean demoMode,
        String provider,
        Instant generatedAt
) {
}
