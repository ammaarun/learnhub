package com.learnhub.course;

import com.learnhub.common.ResourceNotFoundException;
import com.learnhub.course.CourseDtos.CategoryDto;
import com.learnhub.course.CourseDtos.CourseDetailDto;
import com.learnhub.course.CourseDtos.CourseLearningDto;
import com.learnhub.course.CourseDtos.CourseSummaryDto;
import com.learnhub.course.CourseDtos.CreateCourseRequest;
import com.learnhub.course.CourseDtos.CreateLessonRequest;
import com.learnhub.course.CourseDtos.CreateModuleRequest;
import com.learnhub.course.CourseDtos.EnrollmentDto;
import com.learnhub.course.CourseDtos.LessonCompletionResponse;
import com.learnhub.course.CourseDtos.LessonOutlineDto;
import com.learnhub.course.CourseDtos.LessonPlayerDto;
import com.learnhub.course.CourseDtos.ModuleOutlineDto;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.user.RoleName;
import com.learnhub.user.User;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CourseService {

    private final CategoryRepository categoryRepository;
    private final CourseRepository courseRepository;
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository progressRepository;
    private final LearningStreakRepository streakRepository;

    public CourseService(
            CategoryRepository categoryRepository,
            CourseRepository courseRepository,
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            LessonProgressRepository progressRepository,
            LearningStreakRepository streakRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.courseRepository = courseRepository;
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.streakRepository = streakRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories() {
        return categoryRepository.findAll(Sort.by("name").ascending()).stream()
                .map(c -> new CategoryDto(c.getId(), c.getName(), c.getSlug(), c.getDescription(), c.getIconName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<CourseSummaryDto> searchPublishedCourses(
            String search,
            String category,
            DifficultyLevel difficulty,
            int page,
            int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        return courseRepository
                .searchPublished(search, category, difficulty, PageRequest.of(safePage, safeSize, Sort.by("publishedAt").descending()))
                .map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public CourseDetailDto getPublishedCourseBySlug(String slug) {
        Course course = courseRepository.findBySlug(slug)
                .filter(c -> c.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));

        List<ModuleOutlineDto> modules = moduleRepository.findByCourseIdOrderBySortOrderAsc(course.getId()).stream()
                .map(module -> new ModuleOutlineDto(
                        module.getId(),
                        module.getTitle(),
                        module.getDescription(),
                        module.getSortOrder(),
                        lessonRepository.findByModuleIdOrderBySortOrderAsc(module.getId()).stream()
                                .map(l -> new LessonOutlineDto(
                                        l.getId(), l.getTitle(), l.getLessonType(),
                                        l.getDurationMinutes(), l.getXpReward(), l.getSortOrder()))
                                .toList()
                ))
                .toList();

        return new CourseDetailDto(toSummary(course), modules);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> getStudentEnrollments(User student) {
        return enrollmentRepository.findByUserIdOrderByEnrolledAtDesc(student.getId()).stream()
                .map(this::toEnrollmentDto)
                .toList();
    }

    @Transactional
    public EnrollmentDto enrollStudent(User student, UUID courseId) {
        Course course = courseRepository.findById(courseId)
                .filter(c -> c.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found."));

        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())
                .orElseGet(() -> {
                    Enrollment created = new Enrollment();
                    created.setUser(student);
                    created.setCourse(course);
                    created.setStatus(EnrollmentStatus.ACTIVE);
                    created.setProgressPercent(BigDecimal.ZERO);
                    return enrollmentRepository.save(created);
                });

        return toEnrollmentDto(enrollment);
    }

    @Transactional
    public CourseLearningDto getCourseLearningData(User student, UUID courseId) {
        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(student.getId(), courseId)
                .orElseThrow(() -> new AccessDeniedException("Please enroll in this course before accessing lessons."));

        enrollment.setLastAccessedAt(Instant.now());
        enrollmentRepository.save(enrollment);

        List<LessonProgress> progressList = progressRepository.findByUserIdAndCourseId(student.getId(), courseId);
        Map<UUID, Boolean> completedMap = progressList.stream()
                .collect(Collectors.toMap(lp -> lp.getLesson().getId(), LessonProgress::isCompleted, (a, b) -> a || b));

        List<LessonPlayerDto> lessons = lessonRepository.findAllByCourseIdOrdered(courseId).stream()
                .map(l -> new LessonPlayerDto(
                        l.getId(),
                        l.getModule().getId(),
                        l.getModule().getTitle(),
                        l.getTitle(),
                        l.getContentMarkdown(),
                        l.getLessonType(),
                        l.getDurationMinutes(),
                        l.getXpReward(),
                        l.getSortOrder(),
                        l.getResourceUrl(),
                        completedMap.getOrDefault(l.getId(), false)
                ))
                .toList();

        return new CourseLearningDto(toSummary(enrollment.getCourse()), toEnrollmentDto(enrollment), lessons);
    }

    @Transactional
    public LessonCompletionResponse completeLesson(User student, UUID lessonId) {
        Lesson lesson = lessonRepository.findById(lessonId)
                .orElseThrow(() -> new ResourceNotFoundException("Lesson not found."));
        Course course = lesson.getModule().getCourse();

        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())
                .orElseThrow(() -> new AccessDeniedException("Enroll in this course to track lesson completion."));

        LessonProgress progress = progressRepository.findByUserIdAndLessonId(student.getId(), lessonId)
                .orElseGet(() -> {
                    LessonProgress lp = new LessonProgress();
                    lp.setUser(student);
                    lp.setLesson(lesson);
                    return lp;
                });

        boolean alreadyCompleted = progress.isCompleted();
        int xpAwarded = 0;

        LearningStreak streak = streakRepository.findById(student.getId())
                .orElseGet(() -> streakRepository.save(new LearningStreak(student.getId())));

        if (!alreadyCompleted) {
            progress.setCompleted(true);
            progress.setCompletedAt(Instant.now());
            progressRepository.save(progress);

            xpAwarded = lesson.getXpReward();
            streak.setTotalXp(streak.getTotalXp() + xpAwarded);
            updateStreak(streak);
            streakRepository.save(streak);
        }

        long totalLessons = lessonRepository.countByCourseId(course.getId());
        long completedLessons = progressRepository.countCompletedByUserAndCourse(student.getId(), course.getId());
        BigDecimal percent = totalLessons == 0
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(completedLessons)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(totalLessons), 2, RoundingMode.HALF_UP);

        enrollment.setProgressPercent(percent);
        enrollment.setLastAccessedAt(Instant.now());
        if (totalLessons > 0 && completedLessons >= totalLessons) {
            enrollment.setStatus(EnrollmentStatus.COMPLETED);
            if (enrollment.getCompletedAt() == null) {
                enrollment.setCompletedAt(Instant.now());
            }
        }
        enrollmentRepository.save(enrollment);

        return new LessonCompletionResponse(
                lessonId,
                alreadyCompleted,
                xpAwarded,
                streak.getTotalXp(),
                streak.getCurrentStreak(),
                percent,
                enrollment.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public List<CourseSummaryDto> getInstructorCourses(User actor) {
        List<Course> courses = isAdmin(actor)
                ? courseRepository.findAll(Sort.by("createdAt").descending())
                : courseRepository.findByInstructorIdOrderByCreatedAtDesc(actor.getId());
        return courses.stream().map(this::toSummary).toList();
    }

    @Transactional
    public CourseSummaryDto createCourse(User instructor, CreateCourseRequest request) {
        Category category = categoryRepository.findById(request.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));

        Course course = new Course();
        course.setCategory(category);
        course.setInstructor(instructor);
        course.setTitle(request.title().trim());
        course.setSlug(generateUniqueSlug(request.title()));
        course.setDescription(request.description().trim());
        course.setDifficulty(request.difficulty());
        course.setEstimatedHours(request.estimatedHours());
        course.setStatus(CourseStatus.DRAFT);

        return toSummary(courseRepository.save(course));
    }

    @Transactional
    public CourseSummaryDto updateCourseStatus(User actor, UUID courseId, CourseStatus newStatus) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        verifyOwnershipOrAdmin(actor, course);

        course.setStatus(newStatus);
        if (newStatus == CourseStatus.PUBLISHED && course.getPublishedAt() == null) {
            course.setPublishedAt(Instant.now());
        }
        return toSummary(courseRepository.save(course));
    }

    @Transactional
    public ModuleOutlineDto addModule(User actor, UUID courseId, CreateModuleRequest request) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        verifyOwnershipOrAdmin(actor, course);

        CourseModule module = new CourseModule();
        module.setCourse(course);
        module.setTitle(request.title().trim());
        module.setDescription(request.description() == null ? null : request.description().trim());
        module.setSortOrder(request.sortOrder());
        module = moduleRepository.save(module);

        return new ModuleOutlineDto(module.getId(), module.getTitle(), module.getDescription(), module.getSortOrder(), List.of());
    }

    @Transactional
    public LessonOutlineDto addLesson(User actor, UUID moduleId, CreateLessonRequest request) {
        CourseModule module = moduleRepository.findById(moduleId)
                .orElseThrow(() -> new ResourceNotFoundException("Module not found."));
        verifyOwnershipOrAdmin(actor, module.getCourse());

        Lesson lesson = new Lesson();
        lesson.setModule(module);
        lesson.setTitle(request.title().trim());
        lesson.setContentMarkdown(request.contentMarkdown());
        lesson.setLessonType(request.lessonType());
        lesson.setDurationMinutes(request.durationMinutes());
        lesson.setXpReward(request.xpReward());
        lesson.setSortOrder(request.sortOrder());
        lesson.setResourceUrl(request.resourceUrl());
        lesson = lessonRepository.save(lesson);

        return new LessonOutlineDto(
                lesson.getId(), lesson.getTitle(), lesson.getLessonType(),
                lesson.getDurationMinutes(), lesson.getXpReward(), lesson.getSortOrder());
    }

    private void updateStreak(LearningStreak streak) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate last = streak.getLastActivityDate();
        if (last == null) {
            streak.setCurrentStreak(1);
        } else if (last.equals(today)) {
            return;
        } else if (last.equals(today.minusDays(1))) {
            streak.setCurrentStreak(streak.getCurrentStreak() + 1);
        } else {
            streak.setCurrentStreak(1);
        }
        streak.setLastActivityDate(today);
        if (streak.getCurrentStreak() > streak.getLongestStreak()) {
            streak.setLongestStreak(streak.getCurrentStreak());
        }
    }

    private void verifyOwnershipOrAdmin(User actor, Course course) {
        if (!isAdmin(actor) && !course.getInstructor().getId().equals(actor.getId())) {
            throw new AccessDeniedException("You do not own this course.");
        }
    }

    private boolean isAdmin(User user) {
        return user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ADMIN);
    }

    private String generateUniqueSlug(String title) {
        String base = title.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (base.isBlank()) base = "course";
        String candidate = base;
        int counter = 1;
        while (courseRepository.existsBySlug(candidate)) {
            candidate = base + "-" + counter++;
        }
        return candidate;
    }

    public CourseSummaryDto toSummary(Course course) {
        return new CourseSummaryDto(
                course.getId(),
                course.getSlug(),
                course.getTitle(),
                course.getDescription(),
                course.getCategory().getName(),
                course.getCategory().getSlug(),
                course.getDifficulty(),
                course.getStatus(),
                course.getEstimatedHours(),
                course.getInstructor().getFullName(),
                moduleRepository.countByCourseId(course.getId()),
                lessonRepository.countByCourseId(course.getId()),
                course.getPublishedAt()
        );
    }

    public EnrollmentDto toEnrollmentDto(Enrollment e) {
        return new EnrollmentDto(
                e.getId(),
                e.getCourse().getId(),
                e.getCourse().getSlug(),
                e.getCourse().getTitle(),
                e.getCourse().getCategory().getName(),
                e.getCourse().getDifficulty(),
                e.getProgressPercent(),
                e.getStatus(),
                e.getEnrolledAt(),
                e.getCompletedAt()
        );
    }
}
