package com.learnhub.quiz;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizQuestionRepository extends JpaRepository<QuizQuestion, UUID> {
    List<QuizQuestion> findByQuizIdOrderBySortOrderAsc(UUID quizId);
    int countByQuizId(UUID quizId);
}
