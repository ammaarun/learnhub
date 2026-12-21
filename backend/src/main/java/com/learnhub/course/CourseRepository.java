package com.learnhub.course;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CourseRepository extends JpaRepository<Course, UUID> {

    Optional<Course> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Course> findByInstructorIdOrderByCreatedAtDesc(UUID instructorId);

    @Query("""
            SELECT c FROM Course c
            WHERE c.status = com.learnhub.course.CourseStatus.PUBLISHED
              AND (:category IS NULL OR :category = '' OR LOWER(c.category.slug) = LOWER(:category) OR LOWER(c.category.name) = LOWER(:category))
              AND (:difficulty IS NULL OR c.difficulty = :difficulty)
              AND (:search IS NULL OR :search = ''
                   OR LOWER(c.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(c.description) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Course> searchPublished(
            @Param("search") String search,
            @Param("category") String category,
            @Param("difficulty") DifficultyLevel difficulty,
            Pageable pageable
    );
}
