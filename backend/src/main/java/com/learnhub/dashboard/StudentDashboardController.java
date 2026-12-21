package com.learnhub.dashboard;

import com.learnhub.auth.AuthService;
import com.learnhub.auth.dto.UserSummaryDto;
import com.learnhub.course.CourseDtos.EnrollmentDto;
import com.learnhub.course.CourseService;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.user.User;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student/dashboard")
public class StudentDashboardController {

    private final AuthService authService;
    private final CourseService courseService;
    private final LearningStreakRepository streakRepository;
    private final EntityManager entityManager;

    public StudentDashboardController(
            AuthService authService,
            CourseService courseService,
            LearningStreakRepository streakRepository,
            EntityManager entityManager
    ) {
        this.authService = authService;
        this.courseService = courseService;
        this.streakRepository = streakRepository;
        this.entityManager = entityManager;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getStudentDashboard(Authentication authentication) {
        User user = authService.findAuthenticatedUser(authentication);
        UserSummaryDto profile = AuthService.toSummary(user);

        LearningStreak streak = streakRepository.findById(user.getId())
                .orElseGet(() -> new LearningStreak(user.getId()));

        List<EnrollmentDto> enrollments = courseService.getStudentEnrollments(user);
        long completedCourses = enrollments.stream()
                .filter(e -> e.status().name().equals("COMPLETED"))
                .count();
        long completedLessons = countByUser(
                "SELECT COUNT(*) FROM lesson_progress WHERE user_id = :uid AND is_completed = TRUE", user.getId());
        long quizAttempts = countByUser("SELECT COUNT(*) FROM quiz_attempts WHERE user_id = :uid", user.getId());
        long badgesEarned = countByUser("SELECT COUNT(*) FROM user_achievements WHERE user_id = :uid", user.getId());

        return ResponseEntity.ok(Map.of(
                "profile", profile,
                "stats", Map.of(
                        "totalXp", streak.getTotalXp(),
                        "currentStreak", streak.getCurrentStreak(),
                        "longestStreak", streak.getLongestStreak(),
                        "dailyGoalMinutes", streak.getDailyGoalMinutes(),
                        "enrolledCourses", enrollments.size(),
                        "completedCourses", completedCourses,
                        "completedLessons", completedLessons,
                        "quizAttempts", quizAttempts,
                        "badgesEarned", badgesEarned
                ),
                "enrolledCourses", enrollments,
                "recentActivity", List.of(),
                "earnedBadges", List.of()
        ));
    }

    private long countByUser(String nativeSql, java.util.UUID userId) {
        Object result = entityManager.createNativeQuery(nativeSql)
                .setParameter("uid", userId)
                .getSingleResult();
        return ((Number) result).longValue();
    }
}
