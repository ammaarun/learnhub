package com.learnhub.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record AiTutorRequest(
        UUID conversationId,
        UUID courseId,
        UUID lessonId,
        @NotBlank(message = "Prompt cannot be empty")
        @Size(max = 2000, message = "Prompt must be 2000 characters or fewer")
        String prompt
) {
}
