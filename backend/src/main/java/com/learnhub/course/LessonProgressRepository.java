package com.learnhub.course;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LessonProgressRepository extends JpaRepository<LessonProgress, UUID> {
    Optional<LessonProgress> findByUserIdAndLessonId(UUID userId, UUID lessonId);

    @Query("""
            SELECT lp FROM LessonProgress lp
            WHERE lp.user.id = :userId AND lp.lesson.module.course.id = :courseId
            """)
    List<LessonProgress> findByUserIdAndCourseId(@Param("userId") UUID userId, @Param("courseId") UUID courseId);

    @Query("""
            SELECT COUNT(lp) FROM LessonProgress lp
            WHERE lp.user.id = :userId
              AND lp.lesson.module.course.id = :courseId
              AND lp.completed = TRUE
            """)
    long countCompletedByUserAndCourse(@Param("userId") UUID userId, @Param("courseId") UUID courseId);
}
