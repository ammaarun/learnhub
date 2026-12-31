package com.learnhub.dashboard.dto;

import com.learnhub.user.RoleName;
import jakarta.validation.constraints.NotEmpty;
import java.util.Set;

public record UpdateRolesRequest(
        @NotEmpty(message = "At least one role must be specified.")
        Set<RoleName> roles
) {
}
