package com.learnhub.dashboard;

import com.learnhub.auth.AuthService;
import com.learnhub.auth.dto.UserSummaryDto;
import com.learnhub.common.ResourceNotFoundException;
import com.learnhub.dashboard.dto.UpdateRolesRequest;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.validation.Valid;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminDashboardController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final EntityManager entityManager;

    public AdminDashboardController(
            UserRepository userRepository,
            RoleRepository roleRepository,
            EntityManager entityManager
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.entityManager = entityManager;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getAdminDashboard() {
        long totalUsers = userRepository.count();
        long totalStudents = userRepository.countByRoleName(RoleName.STUDENT);
        long totalInstructors = userRepository.countByRoleName(RoleName.INSTRUCTOR);
        long totalAdmins = userRepository.countByRoleName(RoleName.ADMIN);
        long totalCourses = scalarCount("SELECT COUNT(*) FROM courses");
        long publishedCourses = scalarCount("SELECT COUNT(*) FROM courses WHERE status = 'PUBLISHED'");
        long totalEnrollments = scalarCount("SELECT COUNT(*) FROM enrollments");
        long totalQuizAttempts = scalarCount("SELECT COUNT(*) FROM quiz_attempts");

        return ResponseEntity.ok(Map.of(
                "stats", Map.of(
                        "totalUsers", totalUsers,
                        "totalStudents", totalStudents,
                        "totalInstructors", totalInstructors,
                        "totalAdmins", totalAdmins,
                        "totalCourses", totalCourses,
                        "publishedCourses", publishedCourses,
                        "totalEnrollments", totalEnrollments,
                        "totalQuizAttempts", totalQuizAttempts
                )
        ));
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> listUsers(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        Page<UserSummaryDto> result = userRepository
                .searchUsers(search.trim(), PageRequest.of(safePage, safeSize, Sort.by("createdAt").descending()))
                .map(AuthService::toSummary);

        return ResponseEntity.ok(Map.of(
                "items", result.getContent(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "totalPages", result.getTotalPages()
        ));
    }

    @PatchMapping("/users/{userId}/status")
    @Transactional
    public ResponseEntity<UserSummaryDto> toggleUserStatus(
            @PathVariable UUID userId,
            @RequestParam boolean active
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setActive(active);
        if (!active) {
            user.incrementTokenVersion();
        }
        return ResponseEntity.ok(AuthService.toSummary(userRepository.save(user)));
    }

    @PatchMapping("/users/{userId}/roles")
    @Transactional
    public ResponseEntity<UserSummaryDto> updateUserRoles(
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateRolesRequest request,
            Authentication authentication
    ) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        UUID actorId = UUID.fromString(authentication.getName());
        if (actorId.equals(target.getId()) && !request.roles().contains(RoleName.ADMIN)) {
            throw new IllegalArgumentException("You cannot remove your own ADMIN role.");
        }

        Set<Role> resolvedRoles = new HashSet<>();
        for (RoleName roleName : request.roles()) {
            Role role = roleRepository.findByName(roleName)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
            resolvedRoles.add(role);
        }

        target.setRoles(resolvedRoles);
        // Changing roles immediately invalidates all existing access & refresh tokens for this user.
        target.incrementTokenVersion();
        return ResponseEntity.ok(AuthService.toSummary(userRepository.save(target)));
    }

    private long scalarCount(String nativeSql) {
        Object result = entityManager.createNativeQuery(nativeSql).getSingleResult();
        return ((Number) result).longValue();
    }
}
