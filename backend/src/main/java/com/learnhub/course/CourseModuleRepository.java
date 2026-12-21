package com.learnhub.course;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CourseModuleRepository extends JpaRepository<CourseModule, UUID> {
    List<CourseModule> findByCourseIdOrderBySortOrderAsc(UUID courseId);
    long countByCourseId(UUID courseId);
}
