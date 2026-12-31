package com.learnhub.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import com.learnhub.quiz.QuestionType;
import com.learnhub.quiz.Quiz;
import com.learnhub.quiz.QuizOption;
import com.learnhub.quiz.QuizOptionRepository;
import com.learnhub.quiz.QuizQuestion;
import com.learnhub.quiz.QuizQuestionRepository;
import com.learnhub.quiz.QuizRepository;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AchievementsAndDashboardIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private CourseModuleRepository moduleRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private QuizRepository quizRepository;
    @Autowired private QuizQuestionRepository questionRepository;
    @Autowired private QuizOptionRepository optionRepository;
    @Autowired private AchievementRepository achievementRepository;
    @Autowired private UserAchievementRepository userAchievementRepository;
    @Autowired private LearningStreakRepository streakRepository;
    @Autowired private GamificationService gamificationService;
    @Autowired private AchievementService achievementService;
    @Autowired private TransactionTemplate transactionTemplate;

    private Category category;

    @BeforeEach
    void seedReferenceData() {
        for (RoleName roleName : RoleName.values()) {
            roleRepository.findByName(roleName)
                    .orElseGet(() -> roleRepository.save(new Role(roleName, roleName.name())));
        }
        category = categoryRepository.findBySlug("ach-test-cat")
                .orElseGet(() -> categoryRepository.save(new Category("Ach Cat", "ach-test-cat", "desc", "Trophy")));

        seedAchievement(AchievementService.FIRST_LESSON, "First Lesson", "Complete first lesson", "CheckCircle2", 25);
        seedAchievement(AchievementService.FIRST_QUIZ_PASSED, "First Quiz Passed", "Pass first quiz", "ClipboardCheck", 50);
        seedAchievement(AchievementService.STREAK_7_DAYS, "7-Day Streak", "7 day streak", "Flame", 100);
        seedAchievement(AchievementService.COURSE_CHAMPION, "Course Champion", "Complete course", "Trophy", 150);
        seedAchievement(AchievementService.PERFECT_QUIZ, "Perfect Quiz Score", "Score 100%", "Sparkles", 100);
    }

    @Test
    void newUserDashboardIsEmptyAndDataIsIsolated() throws Exception {
        AuthPair freshUser = register("fresh", RoleName.STUDENT);

        mockMvc.perform(get("/api/student/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + freshUser.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.badgesEarned").value(0))
                .andExpect(jsonPath("$.stats.completedCourses").value(0))
                .andExpect(jsonPath("$.earnedBadges.length()").value(0))
                .andExpect(jsonPath("$.recentActivity.length()").value(0))
                .andExpect(jsonPath("$.completedCourses.length()").value(0));
    }

    @Test
    void lessonQuizStreakAwardsAllFiveBadgesOnceAndPopulatesDashboard() throws Exception {
        AuthPair instructor = register("ach-inst", RoleName.INSTRUCTOR);
        AuthPair student = register("ach-stu", RoleName.STUDENT);
        AuthPair other = register("ach-other", RoleName.STUDENT);

        Course course = createSingleLessonCourse(instructor.user());
        Lesson lesson = lessonRepository.findAllByCourseIdOrdered(course.getId()).get(0);
        QuizFixture quizFixture = createSingleQuestionQuiz(course);

        // Enroll student
        mockMvc.perform(post("/api/student/courses/" + course.getId() + "/enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk());

        // Seed 6-day streak ending yesterday so completing lesson bumps streak to 7
        LearningStreak streak = streakRepository.findById(student.user().getId()).orElseThrow();
        streak.setCurrentStreak(6);
        streak.setLongestStreak(6);
        streak.setLastActivityDate(LocalDate.now(ZoneOffset.UTC).minusDays(1));
        streakRepository.saveAndFlush(streak);

        // Complete the only lesson -> unlocks FIRST_LESSON + COURSE_CHAMPION + STREAK_7_DAYS
        mockMvc.perform(post("/api/student/lessons/" + lesson.getId() + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk());

        // Start & submit perfect quiz -> unlocks FIRST_QUIZ_PASSED + PERFECT_QUIZ
        MvcResult start = mockMvc.perform(post("/api/student/quizzes/" + quizFixture.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andReturn();
        String attemptId = objectMapper.readTree(start.getResponse().getContentAsString()).get("attemptId").asText();
        String submitBody = """
                {"answers":[{"questionId":"%s","selectedOptionId":"%s"}]}
                """.formatted(quizFixture.question().getId(), quizFixture.correctOption().getId());
        mockMvc.perform(post("/api/student/attempts/" + attemptId + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.scorePercent").value(100.0));

        // Repeat lesson completion — must NOT duplicate badges
        mockMvc.perform(post("/api/student/lessons/" + lesson.getId() + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk());

        // Check student dashboard has all 5 badges, completed course & activity
        MvcResult dashRes = mockMvc.perform(get("/api/student/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.badgesEarned").value(5))
                .andExpect(jsonPath("$.stats.completedCourses").value(1))
                .andExpect(jsonPath("$.completedCourses.length()").value(1))
                .andExpect(jsonPath("$.earnedBadges.length()").value(5))
                .andReturn();
        JsonNode dashJson = objectMapper.readTree(dashRes.getResponse().getContentAsString());
        assertThat(dashJson.get("recentActivity").size()).isGreaterThanOrEqualTo(5);

        // Other user sees none of this
        mockMvc.perform(get("/api/student/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + other.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.badgesEarned").value(0))
                .andExpect(jsonPath("$.earnedBadges.length()").value(0))
                .andExpect(jsonPath("$.recentActivity.length()").value(0))
                .andExpect(jsonPath("$.completedCourses.length()").value(0));
    }

    @Test
    void concurrentBadgeEvaluationNeverDuplicates() throws Exception {
        User student = register("conc-badge", RoleName.STUDENT).user();
        LearningStreak s = streakRepository.findById(student.getId()).orElseThrow();
        s.setCurrentStreak(7);
        s.setLongestStreak(7);
        streakRepository.saveAndFlush(s);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<List<AchievementService.EarnedBadgeDto>> f1 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return transactionTemplate.execute(status -> {
                    LearningStreak locked = gamificationService.lockOrCreateStreak(student.getId());
                    return achievementService.evaluateAndAward(student, locked);
                });
            });
            Future<List<AchievementService.EarnedBadgeDto>> f2 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return transactionTemplate.execute(status -> {
                    LearningStreak locked = gamificationService.lockOrCreateStreak(student.getId());
                    return achievementService.evaluateAndAward(student, locked);
                });
            });
            ready.await();
            start.countDown();

            int totalAwarded = f1.get(15, java.util.concurrent.TimeUnit.SECONDS).size()
                    + f2.get(15, java.util.concurrent.TimeUnit.SECONDS).size();
            assertThat(totalAwarded).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }

        assertThat(userAchievementRepository.findByUserIdWithAchievement(student.getId())).hasSize(1);
        assertThat(streakRepository.findById(student.getId()).orElseThrow().getTotalXp()).isEqualTo(100);
    }

    private void seedAchievement(String code, String title, String desc, String icon, int xp) {
        achievementRepository.findByCode(code)
                .orElseGet(() -> achievementRepository.save(new Achievement(code, title, desc, icon, xp)));
    }

    private Course createSingleLessonCourse(User instructor) {
        Course c = new Course();
        c.setCategory(category);
        c.setInstructor(instructor);
        c.setTitle("Ach Course " + UUID.randomUUID().toString().substring(0, 6));
        c.setSlug("ach-course-" + UUID.randomUUID().toString().substring(0, 8));
        c.setDescription("Single lesson course for achievement tests.");
        c.setDifficulty(DifficultyLevel.BEGINNER);
        c.setStatus(CourseStatus.PUBLISHED);
        c.setEstimatedHours(1);
        c = courseRepository.save(c);

        CourseModule m = new CourseModule();
        m.setCourse(c);
        m.setTitle("Module 1");
        m.setSortOrder(1);
        m = moduleRepository.save(m);

        Lesson l = new Lesson();
        l.setModule(m);
        l.setTitle("Only Lesson");
        l.setContentMarkdown("Hello!");
        l.setLessonType(LessonType.TEXT);
        l.setDurationMinutes(5);
        l.setXpReward(25);
        l.setSortOrder(1);
        lessonRepository.save(l);

        return c;
    }

    private QuizFixture createSingleQuestionQuiz(Course course) {
        Quiz quiz = new Quiz();
        quiz.setCourse(course);
        quiz.setTitle("Ach Quiz");
        quiz.setPassingScore(70);
        quiz.setXpReward(50);
        quiz.setPublished(true);
        quiz = quizRepository.save(quiz);

        QuizQuestion q = new QuizQuestion();
        q.setQuiz(quiz);
        q.setQuestionType(QuestionType.TRUE_FALSE);
        q.setPrompt("True?");
        q.setExplanation("Yes!");
        q.setPoints(1);
        q.setSortOrder(1);
        q = questionRepository.save(q);

        QuizOption ok = new QuizOption();
        ok.setQuestion(q);
        ok.setOptionText("True");
        ok.setCorrect(true);
        ok.setSortOrder(1);
        ok = optionRepository.save(ok);

        QuizOption no = new QuizOption();
        no.setQuestion(q);
        no.setOptionText("False");
        no.setCorrect(false);
        no.setSortOrder(2);
        optionRepository.save(no);

        return new QuizFixture(quiz, q, ok);
    }

    private AuthPair register(String prefix, RoleName roleName) throws Exception {
        String email = prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@learnhub.test";
        String payload = """
                {"fullName":"%s","email":"%s","password":"Password123!"}
                """.formatted(prefix, email);
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(reg.getResponse().getContentAsString());
        UUID id = UUID.fromString(json.get("user").get("id").asText());
        User user = userRepository.findById(id).orElseThrow();
        if (roleName != RoleName.STUDENT) {
            Role role = roleRepository.findByName(roleName).orElseThrow();
            user.setRoles(Set.of(role));
            user = userRepository.save(user);
        }
        return new AuthPair(user, json.get("accessToken").asText());
    }

    private record AuthPair(User user, String token) {}
    private record QuizFixture(Quiz quiz, QuizQuestion question, QuizOption correctOption) {}
}
