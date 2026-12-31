package com.learnhub.quiz;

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
import com.learnhub.course.CourseRepository;
import com.learnhub.course.CourseStatus;
import com.learnhub.course.DifficultyLevel;
import com.learnhub.course.Enrollment;
import com.learnhub.course.EnrollmentRepository;
import com.learnhub.course.EnrollmentStatus;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.gamification.LearningStreakRepository;
import com.learnhub.quiz.QuizDtos.AnswerSubmission;
import com.learnhub.quiz.QuizDtos.AttemptResultDto;
import com.learnhub.quiz.QuizDtos.SubmitAttemptRequest;
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QuizEngineIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private QuizRepository quizRepository;
    @Autowired private QuizQuestionRepository questionRepository;
    @Autowired private QuizOptionRepository optionRepository;
    @Autowired private QuizAttemptRepository attemptRepository;
    @Autowired private LearningStreakRepository streakRepository;
    @Autowired private com.learnhub.gamification.UserAchievementRepository userAchievementRepository;
    @Autowired private QuizService quizService;
    @Autowired private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    private Category category;

    @BeforeEach
    void setup() {
        for (RoleName roleName : RoleName.values()) {
            roleRepository.findByName(roleName)
                    .orElseGet(() -> roleRepository.save(new Role(roleName, roleName.name())));
        }
        category = categoryRepository.findBySlug("quiz-test-cat")
                .orElseGet(() -> categoryRepository.save(new Category("Quiz Cat", "quiz-test-cat", "desc", "Code2")));
    }

    @Test
    void fullQuizFlowHidesAnswersGradesAllTypesReusesOpenAttemptAndAwardsXpOnce() throws Exception {
        User instructor = registerWithRole("inst", RoleName.INSTRUCTOR).user();
        Course course = createCourse(instructor, CourseStatus.PUBLISHED);
        TestQuiz fixture = createThreeTypeQuiz(course, true, 15);

        AuthPair student = registerWithRole("stu", RoleName.STUDENT);
        AuthPair otherStudent = registerWithRole("other", RoleName.STUDENT);

        // Unenrolled student blocked (403)
        mockMvc.perform(get("/api/student/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/student/quizzes/" + fixture.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isForbidden());

        // Enroll student
        enroll(student.user(), course);
        enroll(otherStudent.user(), course);

        // Start attempt — verify answers/explanations NEVER leak before submission
        MvcResult start1 = mockMvc.perform(post("/api/student/quizzes/" + fixture.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andReturn();
        String startBody = start1.getResponse().getContentAsString();
        assertThat(startBody).doesNotContain("correctText").doesNotContain("explanation").doesNotContain("isCorrect");

        JsonNode startJson1 = objectMapper.readTree(startBody);
        String attemptId = startJson1.get("attemptId").asText();
        String startedAt = startJson1.get("startedAt").asText();

        // Starting again while open returns the SAME attempt & startedAt
        MvcResult startAgain = mockMvc.perform(post("/api/student/quizzes/" + fixture.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attemptId").value(attemptId))
                .andReturn();
        String startedAt2 = objectMapper.readTree(startAgain.getResponse().getContentAsString()).get("startedAt").asText();
        assertThat(Instant.parse(startedAt2).truncatedTo(ChronoUnit.MILLIS))
                .isEqualTo(Instant.parse(startedAt).truncatedTo(ChronoUnit.MILLIS));

        // Another user cannot submit or view this attempt (403)
        String submitAllCorrect = """
                {"answers":[
                  {"questionId":"%s","selectedOptionId":"%s"},
                  {"questionId":"%s","selectedOptionId":"%s"},
                  {"questionId":"%s","textAnswer":"  @override  "}
                ]}
                """.formatted(
                fixture.mcq().getId(), fixture.mcqCorrect().getId(),
                fixture.tf().getId(), fixture.tfCorrect().getId(),
                fixture.fill().getId()
        );
        mockMvc.perform(post("/api/student/attempts/" + attemptId + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherStudent.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitAllCorrect))
                .andExpect(status().isForbidden());

        // Submit valid attempt -> 100%, passed, +50 XP
        mockMvc.perform(post("/api/student/attempts/" + attemptId + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitAllCorrect))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correctAnswers").value(3))
                .andExpect(jsonPath("$.scorePercent").value(100.0))
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.xpAwarded").value(50))
                .andExpect(jsonPath("$.answers[0].explanation").isString());

        // Repeat submission rejected (409)
        mockMvc.perform(post("/api/student/attempts/" + attemptId + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitAllCorrect))
                .andExpect(status().isConflict());

        // Other user cannot view result (403)
        mockMvc.perform(get("/api/student/attempts/" + attemptId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherStudent.token()))
                .andExpect(status().isForbidden());

        // Second passing attempt awards 0 XP
        MvcResult start2 = mockMvc.perform(post("/api/student/quizzes/" + fixture.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andReturn();
        String attemptId2 = objectMapper.readTree(start2.getResponse().getContentAsString()).get("attemptId").asText();
        mockMvc.perform(post("/api/student/attempts/" + attemptId2 + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitAllCorrect))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.passed").value(true))
                .andExpect(jsonPath("$.xpAwarded").value(0));

        // Verify enrollment progress was NOT changed by quiz results
        Enrollment enr = enrollmentRepository.findByUserIdAndCourseId(student.user().getId(), course.getId()).orElseThrow();
        assertThat(enr.getProgressPercent()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(enr.getStatus()).isEqualTo(EnrollmentStatus.ACTIVE);

        // Verify total XP == 50 quiz XP + any earned achievement bonus XP (awarded once)
        int badgeBonus = userAchievementRepository.findByUserIdWithAchievement(student.user().getId()).stream()
                .mapToInt(ua -> ua.getAchievement().getXpReward())
                .sum();
        LearningStreak streak = streakRepository.findById(student.user().getId()).orElseThrow();
        assertThat(streak.getTotalXp()).isEqualTo(50 + badgeBonus);
    }

    @Test
    void concurrentSubmitsOfTwoDistinctAttemptsAwardXpExactlyOnce() throws Exception {
        User instructor = registerWithRole("conc-inst", RoleName.INSTRUCTOR).user();
        Course course = createCourse(instructor, CourseStatus.PUBLISHED);
        TestQuiz fixture = createThreeTypeQuiz(course, true, 15);
        User student = registerWithRole("conc-stu", RoleName.STUDENT).user();
        enroll(student, course);

        QuizAttempt a1 = createOpenAttempt(student, fixture.quiz());
        QuizAttempt a2 = createOpenAttempt(student, fixture.quiz());

        SubmitAttemptRequest req = new SubmitAttemptRequest(List.of(
                new AnswerSubmission(fixture.mcq().getId(), fixture.mcqCorrect().getId(), null),
                new AnswerSubmission(fixture.tf().getId(), fixture.tfCorrect().getId(), null),
                new AnswerSubmission(fixture.fill().getId(), null, "@Override")
        ));

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<AttemptResultDto> f1 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return quizService.submitAttempt(student, a1.getId(), req);
            });
            Future<AttemptResultDto> f2 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return quizService.submitAttempt(student, a2.getId(), req);
            });
            ready.await();
            start.countDown();

            AttemptResultDto r1 = f1.get();
            AttemptResultDto r2 = f2.get();
            assertThat(r1.xpAwarded() + r2.xpAwarded()).isEqualTo(50);
        } finally {
            pool.shutdown();
        }

        int badgeBonus = userAchievementRepository.findByUserIdWithAchievement(student.getId()).stream()
                .mapToInt(ua -> ua.getAchievement().getXpReward())
                .sum();
        LearningStreak streak = streakRepository.findById(student.getId()).orElseThrow();
        assertThat(streak.getTotalXp()).isEqualTo(50 + badgeBonus);
    }

    @Test
    void enforcesTimeLimitDraftCourseAndInstructorOwnership() throws Exception {
        AuthPair owner = registerWithRole("owner", RoleName.INSTRUCTOR);
        AuthPair other = registerWithRole("other-inst", RoleName.INSTRUCTOR);
        Course draftCourse = createCourse(owner.user(), CourseStatus.DRAFT);
        TestQuiz draftCourseQuiz = createThreeTypeQuiz(draftCourse, true, 1);

        AuthPair student = registerWithRole("draft-stu", RoleName.STUDENT);
        enroll(student.user(), draftCourse);

        // Student cannot access quiz in a DRAFT course
        mockMvc.perform(get("/api/student/courses/" + draftCourse.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/student/quizzes/" + draftCourseQuiz.quiz().getId() + "/attempts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isNotFound());

        // Instructor 2 cannot create quiz on Instructor 1's course (403)
        String createPayload = """
                {
                  "title": "Unauthorized Quiz",
                  "passingScore": 70,
                  "xpReward": 20,
                  "published": true,
                  "questions": [{
                    "questionType": "FILL_BLANK",
                    "prompt": "2 + 2?",
                    "correctText": "4",
                    "points": 1,
                    "sortOrder": 1
                  }]
                }
                """;
        mockMvc.perform(post("/api/instructor/courses/" + draftCourse.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + other.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isForbidden());

        // Time limit exceeded rejected (409)
        Course pubCourse = createCourse(owner.user(), CourseStatus.PUBLISHED);
        TestQuiz timed = createThreeTypeQuiz(pubCourse, true, 1);
        enroll(student.user(), pubCourse);
        QuizAttempt expired = createOpenAttempt(student.user(), timed.quiz());
        // started_at is updatable=false in JPA to protect timer integrity; backdate via SQL in test only.
        jdbcTemplate.update(
                "UPDATE quiz_attempts SET started_at = ? WHERE id = ?",
                java.sql.Timestamp.from(Instant.now().minusSeconds(180)),
                expired.getId()
        );

        String submitBody = """
                {"answers":[{"questionId":"%s","selectedOptionId":"%s"}]}
                """.formatted(timed.mcq().getId(), timed.mcqCorrect().getId());
        mockMvc.perform(post("/api/student/attempts/" + expired.getId() + "/submit")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(submitBody))
                .andExpect(status().isConflict());
    }

    private QuizAttempt createOpenAttempt(User student, Quiz quiz) {
        QuizAttempt a = new QuizAttempt();
        a.setUser(student);
        a.setQuiz(quiz);
        a.setTotalQuestions(3);
        a.setCorrectAnswers(0);
        a.setScorePercent(BigDecimal.ZERO);
        a.setPassed(false);
        a.setTimeTakenSeconds(0);
        a.setXpAwarded(0);
        a.setStartedAt(Instant.now());
        a.setSubmittedAt(null);
        return attemptRepository.saveAndFlush(a);
    }

    private Course createCourse(User instructor, CourseStatus status) {
        Course c = new Course();
        c.setCategory(category);
        c.setInstructor(instructor);
        c.setTitle("Course " + UUID.randomUUID().toString().substring(0, 6));
        c.setSlug("course-" + UUID.randomUUID().toString().substring(0, 8));
        c.setDescription("Quiz test course description.");
        c.setDifficulty(DifficultyLevel.BEGINNER);
        c.setStatus(status);
        c.setEstimatedHours(2);
        return courseRepository.save(c);
    }

    private void enroll(User student, Course course) {
        Enrollment e = new Enrollment();
        e.setUser(student);
        e.setCourse(course);
        e.setStatus(EnrollmentStatus.ACTIVE);
        e.setProgressPercent(BigDecimal.ZERO);
        enrollmentRepository.save(e);
    }

    private TestQuiz createThreeTypeQuiz(Course course, boolean published, Integer timeLimitMinutes) {
        Quiz quiz = new Quiz();
        quiz.setCourse(course);
        quiz.setTitle("Test Quiz " + UUID.randomUUID().toString().substring(0, 6));
        quiz.setPassingScore(66);
        quiz.setTimeLimitMinutes(timeLimitMinutes);
        quiz.setXpReward(50);
        quiz.setPublished(published);
        quiz = quizRepository.save(quiz);

        QuizQuestion mcq = new QuizQuestion();
        mcq.setQuiz(quiz);
        mcq.setQuestionType(QuestionType.MULTIPLE_CHOICE);
        mcq.setPrompt("Inheritance keyword?");
        mcq.setExplanation("extends is used for classes.");
        mcq.setPoints(1);
        mcq.setSortOrder(1);
        mcq = questionRepository.save(mcq);

        QuizOption mcqCorrect = saveOption(mcq, "extends", true, 1);
        saveOption(mcq, "implements", false, 2);

        QuizQuestion tf = new QuizQuestion();
        tf.setQuiz(quiz);
        tf.setQuestionType(QuestionType.TRUE_FALSE);
        tf.setPrompt("Multiple class inheritance is allowed?");
        tf.setExplanation("Java supports single class inheritance.");
        tf.setPoints(1);
        tf.setSortOrder(2);
        tf = questionRepository.save(tf);

        saveOption(tf, "True", false, 1);
        QuizOption tfCorrect = saveOption(tf, "False", true, 2);

        QuizQuestion fill = new QuizQuestion();
        fill.setQuiz(quiz);
        fill.setQuestionType(QuestionType.FILL_BLANK);
        fill.setPrompt("Annotation for overriding?");
        fill.setCorrectText("@Override");
        fill.setExplanation("Use @Override.");
        fill.setPoints(1);
        fill.setSortOrder(3);
        fill = questionRepository.save(fill);

        return new TestQuiz(quiz, mcq, mcqCorrect, tf, tfCorrect, fill);
    }

    private QuizOption saveOption(QuizQuestion q, String text, boolean correct, int order) {
        QuizOption o = new QuizOption();
        o.setQuestion(q);
        o.setOptionText(text);
        o.setCorrect(correct);
        o.setSortOrder(order);
        return optionRepository.save(o);
    }

    private AuthPair registerWithRole(String prefix, RoleName roleName) throws Exception {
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
    private record TestQuiz(Quiz quiz, QuizQuestion mcq, QuizOption mcqCorrect, QuizQuestion tf, QuizOption tfCorrect, QuizQuestion fill) {}
}
