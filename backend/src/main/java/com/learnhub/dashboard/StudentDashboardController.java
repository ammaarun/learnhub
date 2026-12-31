package com.learnhub.dashboard;

import com.learnhub.auth.AuthService;
import com.learnhub.auth.dto.UserSummaryDto;
import com.learnhub.course.CourseDtos.EnrollmentDto;
import com.learnhub.course.CourseService;
import com.learnhub.course.EnrollmentStatus;
import com.learnhub.gamification.AchievementService;
import com.learnhub.gamification.AchievementService.EarnedBadgeDto;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.user.User;
import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student/dashboard")
public class StudentDashboardController {

    private static final int MAX_RECENT_ACTIVITY = 15;

    public record ActivityItemDto(String id, String type, String label, Instant timestamp) {
    }

    private final AuthService authService;
    private final CourseService courseService;
    private final LearningStreakRepository streakRepository;
    private final AchievementService achievementService;
    private final EntityManager entityManager;

    public StudentDashboardController(
            AuthService authService,
            CourseService courseService,
            LearningStreakRepository streakRepository,
            AchievementService achievementService,
            EntityManager entityManager
    ) {
        this.authService = authService;
        this.courseService = courseService;
        this.streakRepository = streakRepository;
        this.achievementService = achievementService;
        this.entityManager = entityManager;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getStudentDashboard(Authentication authentication) {
        User user = authService.findAuthenticatedUser(authentication);
        UUID userId = user.getId();
        UserSummaryDto profile = AuthService.toSummary(user);

        LearningStreak streak = streakRepository.findById(userId)
                .orElseGet(() -> new LearningStreak(userId));

        List<EnrollmentDto> enrollments = courseService.getStudentEnrollments(user);
        List<EnrollmentDto> completedCourses = enrollments.stream()
                .filter(e -> e.status() == EnrollmentStatus.COMPLETED)
                .toList();

        List<EarnedBadgeDto> earnedBadges = achievementService.getEarnedBadges(userId);

        long completedLessons = countByUser(
                "SELECT COUNT(*) FROM lesson_progress WHERE user_id = :uid AND is_completed = TRUE", userId);
        long quizAttempts = countByUser(
                "SELECT COUNT(*) FROM quiz_attempts WHERE user_id = :uid AND submitted_at IS NOT NULL", userId);

        List<ActivityItemDto> recentActivity = buildRecentActivity(userId, enrollments, completedCourses, earnedBadges);

        return ResponseEntity.ok(Map.of(
                "profile", profile,
                "stats", Map.of(
                        "totalXp", streak.getTotalXp(),
                        "currentStreak", streak.getCurrentStreak(),
                        "longestStreak", streak.getLongestStreak(),
                        "dailyGoalMinutes", streak.getDailyGoalMinutes(),
                        "enrolledCourses", enrollments.size(),
                        "completedCourses", completedCourses.size(),
                        "completedLessons", completedLessons,
                        "quizAttempts", quizAttempts,
                        "badgesEarned", earnedBadges.size()
                ),
                "enrolledCourses", enrollments,
                "completedCourses", completedCourses,
                "recentActivity", recentActivity,
                "earnedBadges", earnedBadges
        ));
    }

    @SuppressWarnings("unchecked")
    private List<ActivityItemDto> buildRecentActivity(
            UUID userId,
            List<EnrollmentDto> enrollments,
            List<EnrollmentDto> completedCourses,
            List<EarnedBadgeDto> earnedBadges
    ) {
        List<ActivityItemDto> items = new ArrayList<>();

        for (EnrollmentDto e : enrollments) {
            items.add(new ActivityItemDto(
                    "enr-" + e.enrollmentId(),
                    "ENROLLMENT",
                    "Enrolled in " + e.courseTitle(),
                    e.enrolledAt()
            ));
        }

        for (EnrollmentDto e : completedCourses) {
            if (e.completedAt() != null) {
                items.add(new ActivityItemDto(
                        "cc-" + e.enrollmentId(),
                        "COURSE_COMPLETED",
                        "Completed course: " + e.courseTitle(),
                        e.completedAt()
                ));
            }
        }

        for (EarnedBadgeDto b : earnedBadges) {
            items.add(new ActivityItemDto(
                    "badge-" + b.id(),
                    "BADGE",
                    "Earned badge: " + b.title(),
                    b.earnedAt()
            ));
        }

        List<Object[]> lessonRows = entityManager.createNativeQuery("""
                SELECT lp.id, l.title, lp.completed_at
                FROM lesson_progress lp
                JOIN lessons l ON l.id = lp.lesson_id
                WHERE lp.user_id = :uid AND lp.is_completed = TRUE AND lp.completed_at IS NOT NULL
                ORDER BY lp.completed_at DESC
                """)
                .setParameter("uid", userId)
                .setMaxResults(MAX_RECENT_ACTIVITY)
                .getResultList();

        for (Object[] row : lessonRows) {
            items.add(new ActivityItemDto(
                    "les-" + row[0],
                    "LESSON_COMPLETED",
                    "Completed lesson: " + row[1],
                    toInstant(row[2])
            ));
        }

        List<Object[]> quizRows = entityManager.createNativeQuery("""
                SELECT qa.id, q.title, qa.score_percent, qa.passed, qa.submitted_at
                FROM quiz_attempts qa
                JOIN quizzes q ON q.id = qa.quiz_id
                WHERE qa.user_id = :uid AND qa.submitted_at IS NOT NULL
                ORDER BY qa.submitted_at DESC
                """)
                .setParameter("uid", userId)
                .setMaxResults(MAX_RECENT_ACTIVITY)
                .getResultList();

        for (Object[] row : quizRows) {
            boolean passed = Boolean.TRUE.equals(row[3]);
            String label = (passed ? "Passed quiz: " : "Attempted quiz: ") + row[1] + " (" + row[2] + "%)";
            items.add(new ActivityItemDto(
                    "quiz-" + row[0],
                    "QUIZ_SUBMITTED",
                    label,
                    toInstant(row[4])
            ));
        }

        return items.stream()
                .filter(i -> i.timestamp() != null)
                .sorted(Comparator.comparing(ActivityItemDto::timestamp).reversed())
                .limit(MAX_RECENT_ACTIVITY)
                .toList();
    }

    private static Instant toInstant(Object value) {
        if (value instanceof Instant instant) {
            return instant;
        }
        if (value instanceof Timestamp ts) {
            return ts.toInstant();
        }
        if (value instanceof java.time.OffsetDateTime odt) {
            return odt.toInstant();
        }
        return null;
    }

    private long countByUser(String nativeSql, UUID userId) {
        Object result = entityManager.createNativeQuery(nativeSql)
                .setParameter("uid", userId)
                .getSingleResult();
        return ((Number) result).longValue();
    }
}
