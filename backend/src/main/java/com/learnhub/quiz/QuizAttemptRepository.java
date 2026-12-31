package com.learnhub.quiz;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, UUID> {

    Optional<QuizAttempt> findFirstByUserIdAndQuizIdAndSubmittedAtIsNullOrderByStartedAtAsc(UUID userId, UUID quizId);

    List<QuizAttempt> findByUserIdAndQuizIdAndSubmittedAtIsNotNullOrderBySubmittedAtDesc(UUID userId, UUID quizId);

    boolean existsByUserIdAndQuizIdAndPassedTrueAndSubmittedAtIsNotNull(UUID userId, UUID quizId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT qa FROM QuizAttempt qa WHERE qa.id = :attemptId")
    Optional<QuizAttempt> findByIdForUpdate(@Param("attemptId") UUID attemptId);
}
