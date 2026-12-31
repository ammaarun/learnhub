package com.learnhub.gamification;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserAchievementRepository extends JpaRepository<UserAchievement, UUID> {

    @Query("SELECT ua FROM UserAchievement ua JOIN FETCH ua.achievement WHERE ua.user.id = :userId ORDER BY ua.earnedAt DESC")
    List<UserAchievement> findByUserIdWithAchievement(@Param("userId") UUID userId);

    @Query("SELECT ua.achievement.code FROM UserAchievement ua WHERE ua.user.id = :userId")
    Set<String> findEarnedCodesByUserId(@Param("userId") UUID userId);
}
