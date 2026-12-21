package com.learnhub.dashboard;

import com.learnhub.auth.AuthService;
import com.learnhub.course.CourseDtos.CourseSummaryDto;
import com.learnhub.course.CourseService;
import com.learnhub.user.User;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/instructor/dashboard")
public class InstructorDashboardController {

    private final AuthService authService;
    private final CourseService courseService;
    private final EntityManager entityManager;

    public InstructorDashboardController(
            AuthService authService,
            CourseService courseService,
            EntityManager entityManager
    ) {
        this.authService = authService;
        this.courseService = courseService;
        this.entityManager = entityManager;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getInstructorDashboard(Authentication authentication) {
        User user = authService.findAuthenticatedUser(authentication);
        List<CourseSummaryDto> courses = courseService.getInstructorCourses(user);

        long publishedCourses = courses.stream()
                .filter(c -> c.status().name().equals("PUBLISHED"))
                .count();
        long totalEnrollments = countByInstructor("""
                SELECT COUNT(*) FROM enrollments e
                JOIN courses c ON c.id = e.course_id
                WHERE c.instructor_id = :uid
                """, user.getId());
        long completedEnrollments = countByInstructor("""
                SELECT COUNT(*) FROM enrollments e
                JOIN courses c ON c.id = e.course_id
                WHERE c.instructor_id = :uid AND e.status = 'COMPLETED'
                """, user.getId());

        return ResponseEntity.ok(Map.of(
                "profile", AuthService.toSummary(user),
                "stats", Map.of(
                        "totalCourses", courses.size(),
                        "publishedCourses", publishedCourses,
                        "totalEnrollments", totalEnrollments,
                        "completedEnrollments", completedEnrollments
                ),
                "courses", courses
        ));
    }

    private long countByInstructor(String nativeSql, UUID instructorId) {
        Object result = entityManager.createNativeQuery(nativeSql)
                .setParameter("uid", instructorId)
                .getSingleResult();
        return ((Number) result).longValue();
    }
}
