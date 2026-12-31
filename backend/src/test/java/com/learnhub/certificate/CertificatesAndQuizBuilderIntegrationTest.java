package com.learnhub.certificate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.learnhub.certificate.CertificateDtos.CertificateDto;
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
import com.learnhub.user.Role;
import com.learnhub.user.RoleName;
import com.learnhub.user.RoleRepository;
import com.learnhub.user.User;
import com.learnhub.user.UserRepository;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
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
class CertificatesAndQuizBuilderIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private CourseModuleRepository moduleRepository;
    @Autowired private LessonRepository lessonRepository;
    @Autowired private CertificateRepository certificateRepository;
    @Autowired private CertificateService certificateService;

    private Category category;

    @BeforeEach
    void seedReferenceData() {
        for (RoleName roleName : RoleName.values()) {
            roleRepository.findByName(roleName)
                    .orElseGet(() -> roleRepository.save(new Role(roleName, roleName.name())));
        }
        category = categoryRepository.findBySlug("cert-test-cat")
                .orElseGet(() -> categoryRepository.save(new Category("Cert Cat", "cert-test-cat", "desc", "Award")));
    }

    @Test
    void instructorQuizListViewAndOwnershipChecks() throws Exception {
        AuthPair owner = register("cert-inst-owner", RoleName.INSTRUCTOR);
        AuthPair other = register("cert-inst-other", RoleName.INSTRUCTOR);
        Course course = createCourse(owner.user(), 1);

        // Owner creates a valid mixed quiz
        String validPayload = """
                {
                  "title": "Builder Quiz",
                  "instructions": "Answer all questions.",
                  "passingScore": 70,
                  "timeLimitMinutes": 15,
                  "xpReward": 50,
                  "published": true,
                  "questions": [
                    {
                      "questionType": "MULTIPLE_CHOICE",
                      "prompt": "2 + 2 = ?",
                      "explanation": "Basic arithmetic",
                      "points": 1,
                      "sortOrder": 1,
                      "options": [
                        {"optionText": "4", "correct": true, "sortOrder": 1},
                        {"optionText": "5", "correct": false, "sortOrder": 2}
                      ]
                    },
                    {
                      "questionType": "TRUE_FALSE",
                      "prompt": "Sky is blue?",
                      "points": 1,
                      "sortOrder": 2,
                      "options": [
                        {"optionText": "True", "correct": true, "sortOrder": 1},
                        {"optionText": "False", "correct": false, "sortOrder": 2}
                      ]
                    },
                    {
                      "questionType": "FILL_BLANK",
                      "prompt": "Capital of France?",
                      "correctText": "Paris",
                      "points": 1,
                      "sortOrder": 3,
                      "options": []
                    }
                  ]
                }
                """;

        MvcResult created = mockMvc.perform(post("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isCreated())
                .andReturn();

        String quizId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        // Owner can list and view quiz detail (with answer key)
        mockMvc.perform(get("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(quizId))
                .andExpect(jsonPath("$[0].questionCount").value(3));

        mockMvc.perform(get("/api/instructor/quizzes/" + quizId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(quizId))
                .andExpect(jsonPath("$.questions.length()").value(3))
                .andExpect(jsonPath("$.questions[2].correctText").value("Paris"));

        // Other instructor is denied on both list and view
        mockMvc.perform(get("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + other.token()))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/instructor/quizzes/" + quizId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + other.token()))
                .andExpect(status().isForbidden());
    }

    @Test
    void quizCreationValidationRejectsBadQuestions() throws Exception {
        AuthPair owner = register("cert-val-owner", RoleName.INSTRUCTOR);
        Course course = createCourse(owner.user(), 1);

        // Empty fill-in-the-blank
        String emptyBlank = """
                {
                  "title": "Bad Fill Blank",
                  "passingScore": 50,
                  "xpReward": 10,
                  "published": true,
                  "questions": [
                    {
                      "questionType": "FILL_BLANK",
                      "prompt": "Fill this",
                      "correctText": "   ",
                      "points": 1,
                      "sortOrder": 1,
                      "options": []
                    }
                  ]
                }
                """;
        mockMvc.perform(post("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(emptyBlank))
                .andExpect(status().isBadRequest());

        // True/False with 3 options
        String badTf = """
                {
                  "title": "Bad TF",
                  "passingScore": 50,
                  "xpReward": 10,
                  "published": true,
                  "questions": [
                    {
                      "questionType": "TRUE_FALSE",
                      "prompt": "TF?",
                      "points": 1,
                      "sortOrder": 1,
                      "options": [
                        {"optionText": "True", "correct": true, "sortOrder": 1},
                        {"optionText": "False", "correct": false, "sortOrder": 2},
                        {"optionText": "Maybe", "correct": false, "sortOrder": 3}
                      ]
                    }
                  ]
                }
                """;
        mockMvc.perform(post("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badTf))
                .andExpect(status().isBadRequest());

        // MCQ with 2 correct options
        String badMcq = """
                {
                  "title": "Bad MCQ",
                  "passingScore": 50,
                  "xpReward": 10,
                  "published": true,
                  "questions": [
                    {
                      "questionType": "MULTIPLE_CHOICE",
                      "prompt": "Pick one",
                      "points": 1,
                      "sortOrder": 1,
                      "options": [
                        {"optionText": "A", "correct": true, "sortOrder": 1},
                        {"optionText": "B", "correct": true, "sortOrder": 2}
                      ]
                    }
                  ]
                }
                """;
        mockMvc.perform(post("/api/instructor/courses/" + course.getId() + "/quizzes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + owner.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badMcq))
                .andExpect(status().isBadRequest());
    }

    @Test
    void certificateLifecyclePrivacyPublicVerifyAndConcurrency() throws Exception {
        AuthPair instructor = register("cert-flow-inst", RoleName.INSTRUCTOR);
        AuthPair student = register("cert-flow-stu", RoleName.STUDENT);
        AuthPair other = register("cert-flow-other", RoleName.STUDENT);

        Course course = createCourse(instructor.user(), 2);
        List<Lesson> lessons = lessonRepository.findAllByCourseIdOrdered(course.getId());

        // Enroll student
        mockMvc.perform(post("/api/student/courses/" + course.getId() + "/enroll")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk());

        // Cannot claim certificate before finishing course
        mockMvc.perform(post("/api/student/courses/" + course.getId() + "/certificate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isBadRequest());

        // Complete first lesson (still unfinished)
        mockMvc.perform(post("/api/student/lessons/" + lessons.get(0).getId() + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk());

        assertThat(certificateRepository.findByUserIdAndCourseId(student.user().getId(), course.getId())).isEmpty();

        // Complete second lesson -> auto-issues certificate
        mockMvc.perform(post("/api/student/lessons/" + lessons.get(1).getId() + "/complete")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrollmentStatus").value("COMPLETED"));

        // Claim endpoint returns the same certificate without duplicating
        MvcResult claimRes = mockMvc.perform(post("/api/student/courses/" + course.getId() + "/certificate")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode certJson = objectMapper.readTree(claimRes.getResponse().getContentAsString());
        String certId = certJson.get("id").asText();
        String code = certJson.get("verificationCode").asText();
        assertThat(code).startsWith("LH-");

        // Concurrent claims must never create duplicate rows
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Future<CertificateDto> f1 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return certificateService.issueIfCompleted(student.user(), course);
        });
        Future<CertificateDto> f2 = pool.submit(() -> {
            ready.countDown();
            start.await();
            return certificateService.issueIfCompleted(student.user(), course);
        });
        assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
        start.countDown();
        CertificateDto c1 = f1.get(15, TimeUnit.SECONDS);
        CertificateDto c2 = f2.get(15, TimeUnit.SECONDS);
        pool.shutdownNow();

        assertThat(c1.id()).isEqualTo(c2.id()).isEqualTo(UUID.fromString(certId));
        assertThat(certificateRepository.findByUserIdOrderByIssuedAtDesc(student.user().getId())).hasSize(1);

        // Student can list and view own certificate
        mockMvc.perform(get("/api/student/certificates")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(certId));

        mockMvc.perform(get("/api/student/certificates/" + certId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + student.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationCode").value(code));

        // Another user cannot view student's certificate
        mockMvc.perform(get("/api/student/certificates/" + certId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + other.token()))
                .andExpect(status().isForbidden());

        // Public verification returns ONLY recipientName, courseTitle, issuedAt
        MvcResult publicRes = mockMvc.perform(get("/api/public/certificates/" + code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recipientName").value(student.user().getFullName()))
                .andExpect(jsonPath("$.courseTitle").value(course.getTitle()))
                .andExpect(jsonPath("$.issuedAt").exists())
                .andReturn();
        JsonNode publicJson = objectMapper.readTree(publicRes.getResponse().getContentAsString());
        assertThat(publicJson.size()).isEqualTo(3);

        // Invalid verification code returns 404
        mockMvc.perform(get("/api/public/certificates/LH-DOES-NOT-EXIST"))
                .andExpect(status().isNotFound());
    }

    private Course createCourse(User instructor, int lessonCount) {
        Course course = new Course();
        course.setCategory(category);
        course.setInstructor(instructor);
        course.setTitle("Cert Course " + UUID.randomUUID().toString().substring(0, 6));
        course.setSlug("cert-course-" + UUID.randomUUID().toString().substring(0, 8));
        course.setDescription("Course for certificate and quiz builder tests.");
        course.setDifficulty(DifficultyLevel.BEGINNER);
        course.setEstimatedHours(2);
        course.setStatus(CourseStatus.PUBLISHED);
        course = courseRepository.save(course);

        CourseModule module = new CourseModule();
        module.setCourse(course);
        module.setTitle("Module 1");
        module.setSortOrder(1);
        module = moduleRepository.save(module);

        for (int i = 1; i <= lessonCount; i++) {
            Lesson lesson = new Lesson();
            lesson.setModule(module);
            lesson.setTitle("Lesson " + i);
            lesson.setContentMarkdown("Content " + i);
            lesson.setLessonType(LessonType.TEXT);
            lesson.setDurationMinutes(5);
            lesson.setXpReward(25);
            lesson.setSortOrder(i);
            lessonRepository.save(lesson);
        }
        return course;
    }

    private AuthPair register(String prefix, RoleName roleName) throws Exception {
        String email = prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@learnhub.test";
        String body = """
                {
                  "fullName": "%s User",
                  "email": "%s",
                  "password": "StrongPassword123!"
                }
                """.formatted(prefix, email);
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        if (roleName != RoleName.STUDENT) {
            Role role = roleRepository.findByName(roleName).orElseThrow();
            user.setRoles(Set.of(role));
            userRepository.save(user);
            // Re-login so JWT reflects updated role
            MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "%s", "password": "StrongPassword123!"}
                                    """.formatted(email)))
                    .andExpect(status().isOk())
                    .andReturn();
            json = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        }
        return new AuthPair(user, json.get("accessToken").asText());
    }

    private record AuthPair(User user, String token) {
    }
}
