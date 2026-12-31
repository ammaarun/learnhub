package com.learnhub.gamification;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LearningStreakRepository extends JpaRepository<LearningStreak, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ls FROM LearningStreak ls WHERE ls.userId = :userId")
    Optional<LearningStreak> findByUserIdForUpdate(@Param("userId") UUID userId);
}
