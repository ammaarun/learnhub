package com.learnhub.gamification;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LearningStreakRepository extends JpaRepository<LearningStreak, UUID> {
}
