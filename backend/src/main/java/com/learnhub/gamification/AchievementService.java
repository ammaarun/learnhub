package com.learnhub.gamification;

import com.learnhub.user.User;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Evaluates and awards milestone badges atomically inside the caller's transaction.
 * Caller MUST hold a pessimistic write lock on the user's {@link LearningStreak} row
 * (via {@link GamificationService#lockOrCreateStreak(UUID)}) before invoking evaluation.
 */
@Service
public class AchievementService {

    public static final String FIRST_LESSON = "FIRST_LESSON";
    public static final String FIRST_QUIZ_PASSED = "FIRST_QUIZ_PASSED";
    public static final String STREAK_7_DAYS = "STREAK_7_DAYS";
    public static final String COURSE_CHAMPION = "COURSE_CHAMPION";
    public static final String PERFECT_QUIZ = "PERFECT_QUIZ";

    public record EarnedBadgeDto(
            UUID id,
            String code,
            String title,
            String description,
            String iconName,
            int xpReward,
            Instant earnedAt
    ) {
    }

    private final AchievementRepository achievementRepository;
    private final UserAchievementRepository userAchievementRepository;
    private final GamificationService gamificationService;
    private final EntityManager entityManager;

    public AchievementService(
            AchievementRepository achievementRepository,
            UserAchievementRepository userAchievementRepository,
            GamificationService gamificationService,
            EntityManager entityManager
    ) {
        this.achievementRepository = achievementRepository;
        this.userAchievementRepository = userAchievementRepository;
        this.gamificationService = gamificationService;
        this.entityManager = entityManager;
    }

    @Transactional
    public List<EarnedBadgeDto> evaluateAndAward(User user, LearningStreak lockedStreak) {
        // Flush pending lesson/quiz/enrollment writes so native eligibility queries see them.
        entityManager.flush();
        UUID userId = user.getId();
        Set<String> alreadyEarned = userAchievementRepository.findEarnedCodesByUserId(userId);

        List<String> eligibleCodes = new ArrayList<>();
        if (!alreadyEarned.contains(FIRST_LESSON)
                && countForUser("SELECT COUNT(*) FROM lesson_progress WHERE user_id = :uid AND is_completed = TRUE", userId) >= 1) {
            eligibleCodes.add(FIRST_LESSON);
        }
        if (!alreadyEarned.contains(FIRST_QUIZ_PASSED)
                && countForUser("SELECT COUNT(*) FROM quiz_attempts WHERE user_id = :uid AND passed = TRUE AND submitted_at IS NOT NULL", userId) >= 1) {
            eligibleCodes.add(FIRST_QUIZ_PASSED);
        }
        if (!alreadyEarned.contains(STREAK_7_DAYS)
                && (lockedStreak.getCurrentStreak() >= 7 || lockedStreak.getLongestStreak() >= 7)) {
            eligibleCodes.add(STREAK_7_DAYS);
        }
        if (!alreadyEarned.contains(COURSE_CHAMPION)
                && countForUser("SELECT COUNT(*) FROM enrollments WHERE user_id = :uid AND status = 'COMPLETED'", userId) >= 1) {
            eligibleCodes.add(COURSE_CHAMPION);
        }
        if (!alreadyEarned.contains(PERFECT_QUIZ)
                && countForUser("SELECT COUNT(*) FROM quiz_attempts WHERE user_id = :uid AND score_percent >= 100 AND submitted_at IS NOT NULL", userId) >= 1) {
            eligibleCodes.add(PERFECT_QUIZ);
        }

        if (eligibleCodes.isEmpty()) {
            return List.of();
        }

        Map<String, Achievement> catalog = achievementRepository.findAll().stream()
                .collect(Collectors.toMap(Achievement::getCode, Function.identity()));

        List<EarnedBadgeDto> newlyAwarded = new ArrayList<>();
        int bonusXp = 0;

        for (String code : eligibleCodes) {
            Achievement achievement = catalog.get(code);
            if (achievement == null) {
                continue;
            }
            UserAchievement saved = userAchievementRepository.saveAndFlush(new UserAchievement(user, achievement));
            bonusXp += achievement.getXpReward();
            newlyAwarded.add(toDto(saved));
        }

        if (bonusXp > 0) {
            gamificationService.awardXpAndUpdateStreak(lockedStreak, bonusXp);
        }

        return newlyAwarded;
    }

    @Transactional(readOnly = true)
    public List<EarnedBadgeDto> getEarnedBadges(UUID userId) {
        return userAchievementRepository.findByUserIdWithAchievement(userId).stream()
                .map(AchievementService::toDto)
                .toList();
    }

    private static EarnedBadgeDto toDto(UserAchievement ua) {
        Achievement a = ua.getAchievement();
        return new EarnedBadgeDto(
                ua.getId(),
                a.getCode(),
                a.getTitle(),
                a.getDescription(),
                a.getIconName(),
                a.getXpReward(),
                ua.getEarnedAt()
        );
    }

    private long countForUser(String nativeSql, UUID userId) {
        Object result = entityManager.createNativeQuery(nativeSql)
                .setParameter("uid", userId)
                .getSingleResult();
        return ((Number) result).longValue();
    }
}
