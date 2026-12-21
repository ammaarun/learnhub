package com.learnhub.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
        String fullName,

        @Size(max = 1000, message = "Bio must be 1000 characters or fewer")
        String bio,

        @Size(max = 500, message = "Avatar URL must be 500 characters or fewer")
        String avatarUrl
) {
}
