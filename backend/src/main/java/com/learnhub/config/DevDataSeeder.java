package com.learnhub.config;

import com.learnhub.course.Category;
import com.learnhub.course.CategoryRepository;
import com.learnhub.course.Course;
import com.learnhub.course.CourseModule;
import com.learnhub.course.CourseModuleRepository;
import com.learnhub.course.CourseRepository;
import com.learnhub.course.CourseStatus;
import com.learnhub.course.DifficultyLevel;
import com.learnhub.course.Lesson;
import com.learnhub.course.LessonRepository;
import com.learnhub.course.LessonType;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import java.time.Instant;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Safe dev-only demo account and flagship course catalog seeder.
 * Disabled in prod profile. Passwords come from environment variables.
 */
@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final LearningStreakRepository streakRepository;
    private final CategoryRepository categoryRepository;
    private final CourseRepository courseRepository;
    private final CourseModuleRepository moduleRepository;
    private final LessonRepository lessonRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${DEMO_STUDENT_PASSWORD:}")
    private String studentPassword;

    @Value("${DEMO_INSTRUCTOR_PASSWORD:}")
    private String instructorPassword;

    @Value("${DEMO_ADMIN_PASSWORD:}")
    private String adminPassword;

    public DevDataSeeder(
            UserRepository userRepository,
            RoleRepository roleRepository,
            LearningStreakRepository streakRepository,
            CategoryRepository categoryRepository,
            CourseRepository courseRepository,
            CourseModuleRepository moduleRepository,
            LessonRepository lessonRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.streakRepository = streakRepository;
        this.categoryRepository = categoryRepository;
        this.courseRepository = courseRepository;
        this.moduleRepository = moduleRepository;
        this.lessonRepository = lessonRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAccount("student@learnhub.demo", "Demo Student", RoleName.STUDENT, studentPassword, "DEMO_STUDENT_PASSWORD");
        User instructor = seedAccount(
                "instructor@learnhub.demo", "Demo Instructor", RoleName.INSTRUCTOR, instructorPassword, "DEMO_INSTRUCTOR_PASSWORD");
        seedAccount("admin@learnhub.demo", "Demo Admin", RoleName.ADMIN, adminPassword, "DEMO_ADMIN_PASSWORD");

        if (instructor != null) {
            seedCatalog(instructor);
        }
    }

    private User seedAccount(String email, String fullName, RoleName roleName, String envPassword, String envName) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            if (envPassword == null || envPassword.isBlank()) {
                log.info("Skipping dev seed account {} because {} is not set.", email, envName);
                return null;
            }
            Role role = roleRepository.findByName(roleName).orElse(null);
            if (role == null) {
                log.warn("Role {} missing; skipping seed for {}.", roleName, email);
                return null;
            }
            User user = new User();
            user.setEmail(email);
            user.setFullName(fullName);
            user.setPasswordHash(passwordEncoder.encode(envPassword));
            user.setRoles(Set.of(role));
            user.setEmailVerified(true);
            user = userRepository.save(user);
            streakRepository.save(new LearningStreak(user.getId()));
            log.info("Seeded dev demo account: {} ({})", email, roleName);
            return user;
        });
    }

    private void seedCatalog(User instructor) {
        Category languages = ensureCategory("Languages", "languages", "Build clear speaking, writing, and grammar confidence.", "Languages");
        Category programming = ensureCategory("Programming", "programming", "Master modern software engineering foundations.", "Code2");
        Category webDev = ensureCategory("Web Development", "web-development", "Design and build responsive web applications.", "Globe");
        Category career = ensureCategory("Career Skills", "career-skills", "Everyday digital productivity and workplace skills.", "Briefcase");

        seedCourse(
                instructor, languages, "english-communication", "English Communication",
                "Build confident speaking, crisp business writing, and everyday grammar mastery through bite-sized interactive dialogues.",
                DifficultyLevel.BEGINNER, 14,
                "Professional Introductions",
                "Clear introductions help you make a strong first impression in meetings and interviews.\n\nKey structure:\n1. Your name & current role\n2. One value-focused strength or project\n3. A friendly question to invite conversation\n\nPractice tip: Record yourself for 30 seconds and check pacing and clarity."
        );
        seedCourse(
                instructor, programming, "java-programming", "Java Programming",
                "Master Java 21 fundamentals, object-oriented design, collections, streams, and Spring Boot readiness with hands-on quizzes.",
                DifficultyLevel.INTERMEDIATE, 24,
                "Object-Oriented Design & Inheritance",
                "Inheritance lets a subclass reuse fields and behavior from a parent class using the `extends` keyword.\n\nExample:\n`class Animal { void speak() { ... } }`\n`class Dog extends Animal { @Override void speak() { System.out.println(\"Woof!\"); } }`\n\nBest practice: Prefer composition when classes do not share a true 'is-a' relationship."
        );
        seedCourse(
                instructor, programming, "python-fundamentals", "Python Fundamentals",
                "Learn clean, readable Python from variables and loops to data structures, file I/O, and automation-ready mini projects.",
                DifficultyLevel.BEGINNER, 18,
                "Lists, Dictionaries & Loops",
                "Python collections make data processing expressive and concise.\n\n- Use a `list` for ordered sequences.\n- Use a `dict` for fast key-value lookups.\n- Use list comprehensions when transforming simple sequences clearly."
        );
        seedCourse(
                instructor, webDev, "web-development", "Web Development",
                "Go from semantic HTML and responsive CSS to interactive TypeScript and React interfaces built for modern devices.",
                DifficultyLevel.INTERMEDIATE, 28,
                "Responsive Layouts & Component Thinking",
                "Modern interfaces adapt gracefully from mobile phones to widescreen displays.\n\nStart with semantic HTML landmarks (`header`, `main`, `section`, `footer`), apply CSS Grid or Flexbox, and break repeated UI into reusable typed components."
        );
        seedCourse(
                instructor, career, "digital-skills", "Digital Skills",
                "Sharpen productivity, cloud collaboration, spreadsheet formulas, cyber hygiene, and AI literacy for the modern workplace.",
                DifficultyLevel.BEGINNER, 10,
                "Cyber Hygiene & Password Safety",
                "Protecting your digital workspace starts with simple habits:\n1. Use unique passwords in a password manager.\n2. Enable multi-factor authentication (MFA).\n3. Verify sender domains before clicking links in urgent messages."
        );
    }

    private Category ensureCategory(String name, String slug, String description, String iconName) {
        return categoryRepository.findBySlug(slug)
                .orElseGet(() -> categoryRepository.save(new Category(name, slug, description, iconName)));
    }

    private void seedCourse(
            User instructor,
            Category category,
            String slug,
            String title,
            String description,
            DifficultyLevel difficulty,
            int hours,
            String moduleTitle,
            String lessonBody
    ) {
        if (courseRepository.existsBySlug(slug)) {
            return;
        }
        Course course = new Course();
        course.setCategory(category);
        course.setInstructor(instructor);
        course.setSlug(slug);
        course.setTitle(title);
        course.setDescription(description);
        course.setDifficulty(difficulty);
        course.setEstimatedHours(hours);
        course.setStatus(CourseStatus.PUBLISHED);
        course.setPublishedAt(Instant.now());
        course = courseRepository.save(course);

        CourseModule module = new CourseModule();
        module.setCourse(course);
        module.setTitle("Module 1: " + moduleTitle);
        module.setDescription("Core concepts and practical examples for " + title + ".");
        module.setSortOrder(1);
        module = moduleRepository.save(module);

        Lesson lesson1 = new Lesson();
        lesson1.setModule(module);
        lesson1.setTitle("1. " + moduleTitle + " Essentials");
        lesson1.setContentMarkdown(lessonBody);
        lesson1.setLessonType(LessonType.TEXT);
        lesson1.setDurationMinutes(10);
        lesson1.setXpReward(25);
        lesson1.setSortOrder(1);
        lessonRepository.save(lesson1);

        Lesson lesson2 = new Lesson();
        lesson2.setModule(module);
        lesson2.setTitle("2. Quick Practice Check");
        lesson2.setContentMarkdown("Apply what you just learned in " + title + ".\n\nSummarize the three most important takeaways in your own words, then mark this lesson complete to earn +30 XP and advance your course progress.");
        lesson2.setLessonType(LessonType.INTERACTIVE);
        lesson2.setDurationMinutes(8);
        lesson2.setXpReward(30);
        lesson2.setSortOrder(2);
        lessonRepository.save(lesson2);

        log.info("Seeded dev course: {}", title);
    }
}
