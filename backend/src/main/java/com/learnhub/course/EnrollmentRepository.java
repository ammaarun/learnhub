package com.learnhub.course;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    Optional<Enrollment> findByUserIdAndCourseId(UUID userId, UUID courseId);
    List<Enrollment> findByUserIdOrderByEnrolledAtDesc(UUID userId);
    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);
    long countByCourseId(UUID courseId);
}
