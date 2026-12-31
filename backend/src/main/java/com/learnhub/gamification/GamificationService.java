package com.learnhub.gamification;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Centralized server-side XP and streak mutation service.
 * Uses a pessimistic write lock on the user's {@link LearningStreak} row to serialize
 * concurrent XP awards (e.g., two quiz attempts submitted simultaneously).
 */
@Service
public class GamificationService {

    private final LearningStreakRepository streakRepository;

    public GamificationService(LearningStreakRepository streakRepository) {
        this.streakRepository = streakRepository;
    }

    @Transactional
    public LearningStreak lockOrCreateStreak(UUID userId) {
        return streakRepository.findByUserIdForUpdate(userId).orElseGet(() -> {
            streakRepository.saveAndFlush(new LearningStreak(userId));
            return streakRepository.findByUserIdForUpdate(userId)
                    .orElseGet(() -> streakRepository.findById(userId).orElseThrow());
        });
    }

    @Transactional
    public LearningStreak awardXpAndUpdateStreak(LearningStreak lockedStreak, int xpAmount) {
        if (xpAmount > 0) {
            lockedStreak.setTotalXp(lockedStreak.getTotalXp() + xpAmount);
        }
        updateStreak(lockedStreak);
        return streakRepository.save(lockedStreak);
    }

    private void updateStreak(LearningStreak streak) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate last = streak.getLastActivityDate();
        if (last == null) {
            streak.setCurrentStreak(1);
        } else if (last.equals(today)) {
            return;
        } else if (last.equals(today.minusDays(1))) {
            streak.setCurrentStreak(streak.getCurrentStreak() + 1);
        } else {
            streak.setCurrentStreak(1);
        }
        streak.setLastActivityDate(today);
        if (streak.getCurrentStreak() > streak.getLongestStreak()) {
            streak.setLongestStreak(streak.getCurrentStreak());
        }
    }
}
