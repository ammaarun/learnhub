package com.learnhub.course;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CourseDtos {

    private CourseDtos() {
    }

    public record CategoryDto(Long id, String name, String slug, String description, String iconName) {
    }

    public record CourseSummaryDto(
            UUID id,
            String slug,
            String title,
            String description,
            String categoryName,
            String categorySlug,
            DifficultyLevel difficulty,
            CourseStatus status,
            int estimatedHours,
            String instructorName,
            long moduleCount,
            long lessonCount,
            Instant publishedAt
    ) {
    }

    public record LessonOutlineDto(
            UUID id,
            String title,
            LessonType lessonType,
            int durationMinutes,
            int xpReward,
            int sortOrder
    ) {
    }

    public record ModuleOutlineDto(
            UUID id,
            String title,
            String description,
            int sortOrder,
            List<LessonOutlineDto> lessons
    ) {
    }

    public record CourseDetailDto(
            CourseSummaryDto summary,
            List<ModuleOutlineDto> modules
    ) {
    }

    public record LessonPlayerDto(
            UUID id,
            UUID moduleId,
            String moduleTitle,
            String title,
            String contentMarkdown,
            LessonType lessonType,
            int durationMinutes,
            int xpReward,
            int sortOrder,
            String resourceUrl,
            boolean completed
    ) {
    }

    public record EnrollmentDto(
            UUID enrollmentId,
            UUID courseId,
            String courseSlug,
            String courseTitle,
            String categoryName,
            DifficultyLevel difficulty,
            BigDecimal progressPercent,
            EnrollmentStatus status,
            Instant enrolledAt,
            Instant completedAt
    ) {
    }

    public record CourseLearningDto(
            CourseSummaryDto course,
            EnrollmentDto enrollment,
            List<LessonPlayerDto> lessons
    ) {
    }

    public record LessonCompletionResponse(
            UUID lessonId,
            boolean alreadyCompleted,
            int xpAwarded,
            int totalXp,
            int currentStreak,
            BigDecimal progressPercent,
            EnrollmentStatus enrollmentStatus
    ) {
    }

    public record CreateCourseRequest(
            @NotNull Long categoryId,
            @NotBlank @Size(min = 3, max = 200) String title,
            @NotBlank @Size(min = 10, max = 2000) String description,
            @NotNull DifficultyLevel difficulty,
            @Min(1) @Max(500) int estimatedHours
    ) {
    }

    public record CreateModuleRequest(
            @NotBlank @Size(min = 2, max = 200) String title,
            @Size(max = 1000) String description,
            int sortOrder
    ) {
    }

    public record CreateLessonRequest(
            @NotBlank @Size(min = 2, max = 200) String title,
            @NotBlank String contentMarkdown,
            @NotNull LessonType lessonType,
            @Min(1) @Max(240) int durationMinutes,
            @Min(0) @Max(500) int xpReward,
            int sortOrder,
            @Size(max = 500) String resourceUrl
    ) {
    }
}
