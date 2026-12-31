package com.learnhub.quiz;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizRepository extends JpaRepository<Quiz, UUID> {
    List<Quiz> findByCourseIdAndPublishedTrueOrderByCreatedAtAsc(UUID courseId);
    List<Quiz> findByCourseIdOrderByCreatedAtAsc(UUID courseId);
    Optional<Quiz> findByCourseIdAndTitle(UUID courseId, String title);
    boolean existsByCourseIdAndTitle(UUID courseId, String title);
}
