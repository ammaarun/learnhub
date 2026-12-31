package com.learnhub.quiz;

import com.learnhub.common.ConflictException;
import com.learnhub.common.ResourceNotFoundException;
import com.learnhub.course.Course;
import com.learnhub.course.CourseModule;
import com.learnhub.course.CourseModuleRepository;
import com.learnhub.course.CourseRepository;
import com.learnhub.course.CourseStatus;
import com.learnhub.course.EnrollmentRepository;
import com.learnhub.gamification.AchievementService;
import com.learnhub.gamification.GamificationService;
import com.learnhub.gamification.LearningStreak;
import com.learnhub.quiz.QuizDtos.AnswerSubmission;
import com.learnhub.quiz.QuizDtos.AttemptHistoryItemDto;
import com.learnhub.quiz.QuizDtos.AttemptResultDto;
import com.learnhub.quiz.QuizDtos.CreateOptionRequest;
import com.learnhub.quiz.QuizDtos.CreateQuestionRequest;
import com.learnhub.quiz.QuizDtos.CreateQuizRequest;
import com.learnhub.quiz.QuizDtos.InstructorOptionDto;
import com.learnhub.quiz.QuizDtos.InstructorQuestionDto;
import com.learnhub.quiz.QuizDtos.InstructorQuizDetailDto;
import com.learnhub.quiz.QuizDtos.InstructorQuizSummaryDto;
import com.learnhub.quiz.QuizDtos.QuestionResultDto;
import com.learnhub.quiz.QuizDtos.QuizSummaryDto;
import com.learnhub.quiz.QuizDtos.StartAttemptResponse;
import com.learnhub.quiz.QuizDtos.SubmitAttemptRequest;
import com.learnhub.quiz.QuizDtos.TakeOptionDto;
import com.learnhub.quiz.QuizDtos.TakeQuestionDto;
import com.learnhub.user.RoleName;
import com.learnhub.user.User;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuizQuestionRepository questionRepository;
    private final QuizOptionRepository optionRepository;
    private final QuizAttemptRepository attemptRepository;
    private final QuizAnswerRepository answerRepository;
    private final CourseRepository courseRepository;
    private final CourseModuleRepository moduleRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final GamificationService gamificationService;
    private final AchievementService achievementService;

    public QuizService(
            QuizRepository quizRepository,
            QuizQuestionRepository questionRepository,
            QuizOptionRepository optionRepository,
            QuizAttemptRepository attemptRepository,
            QuizAnswerRepository answerRepository,
            CourseRepository courseRepository,
            CourseModuleRepository moduleRepository,
            EnrollmentRepository enrollmentRepository,
            GamificationService gamificationService,
            AchievementService achievementService
    ) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.attemptRepository = attemptRepository;
        this.answerRepository = answerRepository;
        this.courseRepository = courseRepository;
        this.moduleRepository = moduleRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.gamificationService = gamificationService;
        this.achievementService = achievementService;
    }

    @Transactional(readOnly = true)
    public List<QuizSummaryDto> listCourseQuizzesForStudent(User student, UUID courseId) {
        Course course = courseRepository.findById(courseId)
                .filter(c -> c.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Published course not found."));

        requireEnrollment(student.getId(), course.getId());

        return quizRepository.findByCourseIdAndPublishedTrueOrderByCreatedAtAsc(course.getId()).stream()
                .map(quiz -> toSummary(student.getId(), quiz))
                .toList();
    }

    @Transactional
    public StartAttemptResponse startAttempt(User student, UUID quizId) {
        Quiz quiz = requirePublishedQuizAndCourse(quizId);
        requireEnrollment(student.getId(), quiz.getCourse().getId());

        List<QuizQuestion> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId());
        if (questions.isEmpty()) {
            throw new IllegalArgumentException("This quiz has no questions yet.");
        }

        // Lock per-user streak row to prevent duplicate open attempts from concurrent starts.
        gamificationService.lockOrCreateStreak(student.getId());

        QuizAttempt attempt = attemptRepository
                .findFirstByUserIdAndQuizIdAndSubmittedAtIsNullOrderByStartedAtAsc(student.getId(), quiz.getId())
                .orElseGet(() -> {
                    QuizAttempt created = new QuizAttempt();
                    created.setUser(student);
                    created.setQuiz(quiz);
                    created.setTotalQuestions(questions.size());
                    created.setCorrectAnswers(0);
                    created.setScorePercent(BigDecimal.ZERO);
                    created.setPassed(false);
                    created.setTimeTakenSeconds(0);
                    created.setXpAwarded(0);
                    created.setStartedAt(Instant.now());
                    created.setSubmittedAt(null);
                    return attemptRepository.save(created);
                });

        List<TakeQuestionDto> takeQuestions = questions.stream()
                .map(q -> new TakeQuestionDto(
                        q.getId(),
                        q.getQuestionType(),
                        q.getPrompt(),
                        q.getPoints(),
                        q.getSortOrder(),
                        q.getQuestionType() == QuestionType.FILL_BLANK
                                ? List.of()
                                : optionRepository.findByQuestionIdOrderBySortOrderAsc(q.getId()).stream()
                                        .map(opt -> new TakeOptionDto(opt.getId(), opt.getOptionText(), opt.getSortOrder()))
                                        .toList()
                ))
                .toList();

        return new StartAttemptResponse(
                attempt.getId(),
                quiz.getId(),
                quiz.getCourse().getId(),
                quiz.getTitle(),
                quiz.getInstructions(),
                quiz.getPassingScore(),
                quiz.getTimeLimitMinutes(),
                quiz.getXpReward(),
                attempt.getStartedAt(),
                takeQuestions
        );
    }

    @Transactional
    public AttemptResultDto submitAttempt(User student, UUID attemptId, SubmitAttemptRequest request) {
        // Lock per-user streak row FIRST to serialize concurrent submits for the same user
        // (guarantees XP is awarded at most once across two simultaneous attempts!).
        LearningStreak lockedStreak = gamificationService.lockOrCreateStreak(student.getId());

        QuizAttempt attempt = attemptRepository.findByIdForUpdate(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz attempt not found."));

        if (!attempt.getUser().getId().equals(student.getId())) {
            throw new AccessDeniedException("You do not own this quiz attempt.");
        }

        Quiz quiz = requirePublishedQuizAndCourse(attempt.getQuiz().getId());
        requireEnrollment(student.getId(), quiz.getCourse().getId());

        if (attempt.getSubmittedAt() != null) {
            throw new ConflictException("This quiz attempt has already been submitted.");
        }

        Instant now = Instant.now();
        long elapsedSeconds = Math.max(0L, Duration.between(attempt.getStartedAt(), now).getSeconds());
        if (quiz.getTimeLimitMinutes() != null && elapsedSeconds > quiz.getTimeLimitMinutes() * 60L) {
            throw new ConflictException("Time limit exceeded for this quiz attempt.");
        }

        List<QuizQuestion> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId());
        Map<UUID, QuizQuestion> questionMap = questions.stream()
                .collect(Collectors.toMap(QuizQuestion::getId, Function.identity()));

        Map<UUID, AnswerSubmission> submissionMap = new HashMap<>();
        Set<UUID> seenQuestions = new HashSet<>();
        for (AnswerSubmission sub : request.answers()) {
            if (!questionMap.containsKey(sub.questionId())) {
                throw new IllegalArgumentException("Submitted question does not belong to this quiz.");
            }
            if (!seenQuestions.add(sub.questionId())) {
                throw new IllegalArgumentException("Duplicate answer submitted for question: " + sub.questionId());
            }
            submissionMap.put(sub.questionId(), sub);
        }

        int correctCount = 0;
        int totalPoints = 0;
        int earnedPoints = 0;
        List<QuizAnswer> savedAnswers = new ArrayList<>();

        for (QuizQuestion question : questions) {
            totalPoints += question.getPoints();
            AnswerSubmission sub = submissionMap.get(question.getId());
            List<QuizOption> options = question.getQuestionType() == QuestionType.FILL_BLANK
                    ? List.of()
                    : optionRepository.findByQuestionIdOrderBySortOrderAsc(question.getId());

            QuizAnswer answer = new QuizAnswer();
            answer.setAttempt(attempt);
            answer.setQuestion(question);

            boolean isCorrect = false;
            if (question.getQuestionType() == QuestionType.FILL_BLANK) {
                String text = (sub == null || sub.textAnswer() == null) ? null : sub.textAnswer().trim();
                answer.setTextAnswer(text);
                if (text != null && question.getCorrectText() != null) {
                    isCorrect = text.equalsIgnoreCase(question.getCorrectText().trim());
                }
            } else {
                if (sub != null && sub.selectedOptionId() != null) {
                    QuizOption chosen = options.stream()
                            .filter(o -> o.getId().equals(sub.selectedOptionId()))
                            .findFirst()
                            .orElseThrow(() -> new IllegalArgumentException("Selected option does not belong to this question."));
                    answer.setSelectedOption(chosen);
                    isCorrect = chosen.isCorrect();
                }
            }

            answer.setCorrect(isCorrect);
            if (isCorrect) {
                correctCount += 1;
                earnedPoints += question.getPoints();
            }
            savedAnswers.add(answerRepository.save(answer));
        }

        BigDecimal scorePercent = totalPoints == 0
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(earnedPoints)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(BigDecimal.valueOf(totalPoints), 2, RoundingMode.HALF_UP);
        boolean passed = scorePercent.compareTo(BigDecimal.valueOf(quiz.getPassingScore())) >= 0;

        int xpAwarded = 0;
        if (passed && !attemptRepository.existsByUserIdAndQuizIdAndPassedTrueAndSubmittedAtIsNotNull(student.getId(), quiz.getId())) {
            xpAwarded = quiz.getXpReward();
            gamificationService.awardXpAndUpdateStreak(lockedStreak, xpAwarded);
        }

        attempt.setTotalQuestions(questions.size());
        attempt.setCorrectAnswers(correctCount);
        attempt.setScorePercent(scorePercent);
        attempt.setPassed(passed);
        attempt.setTimeTakenSeconds((int) Math.min(Integer.MAX_VALUE, elapsedSeconds));
        attempt.setXpAwarded(xpAwarded);
        attempt.setSubmittedAt(now);
        attemptRepository.save(attempt);

        // Award qualifying badges (First Quiz Passed, Perfect Quiz Score, 7-Day Streak, etc.)
        // in the same locked transaction. Does NOT alter lesson progress or enrollment completion.
        achievementService.evaluateAndAward(student, lockedStreak);

        return buildResultDto(attempt, quiz, questions, savedAnswers);
    }

    @Transactional(readOnly = true)
    public List<AttemptHistoryItemDto> getAttemptHistory(User student, UUID quizId) {
        Quiz quiz = requirePublishedQuizAndCourse(quizId);
        requireEnrollment(student.getId(), quiz.getCourse().getId());

        return attemptRepository
                .findByUserIdAndQuizIdAndSubmittedAtIsNotNullOrderBySubmittedAtDesc(student.getId(), quiz.getId())
                .stream()
                .map(a -> new AttemptHistoryItemDto(
                        a.getId(),
                        a.getTotalQuestions(),
                        a.getCorrectAnswers(),
                        a.getScorePercent(),
                        a.isPassed(),
                        a.getTimeTakenSeconds(),
                        a.getXpAwarded(),
                        a.getStartedAt(),
                        a.getSubmittedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public AttemptResultDto getAttemptResult(User student, UUID attemptId) {
        QuizAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz attempt not found."));

        if (!attempt.getUser().getId().equals(student.getId())) {
            throw new AccessDeniedException("You do not own this quiz attempt.");
        }
        if (attempt.getSubmittedAt() == null) {
            throw new ConflictException("This quiz attempt has not been submitted yet.");
        }

        Quiz quiz = attempt.getQuiz();
        List<QuizQuestion> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId());
        List<QuizAnswer> answers = answerRepository.findByAttemptId(attempt.getId());
        return buildResultDto(attempt, quiz, questions, answers);
    }

    @Transactional(readOnly = true)
    public List<InstructorQuizSummaryDto> listCourseQuizzesForInstructor(User actor, UUID courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        verifyOwnershipOrAdmin(actor, course);

        return quizRepository.findByCourseIdOrderByCreatedAtAsc(course.getId()).stream()
                .map(quiz -> new InstructorQuizSummaryDto(
                        quiz.getId(),
                        course.getId(),
                        quiz.getModule() == null ? null : quiz.getModule().getId(),
                        quiz.getTitle(),
                        quiz.getInstructions(),
                        quiz.getPassingScore(),
                        quiz.getTimeLimitMinutes(),
                        quiz.getXpReward(),
                        quiz.isPublished(),
                        questionRepository.countByQuizId(quiz.getId()),
                        quiz.getCreatedAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public InstructorQuizDetailDto getQuizForInstructor(User actor, UUID quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found."));
        Course course = quiz.getCourse();
        verifyOwnershipOrAdmin(actor, course);

        List<InstructorQuestionDto> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId()).stream()
                .map(q -> new InstructorQuestionDto(
                        q.getId(),
                        q.getQuestionType(),
                        q.getPrompt(),
                        q.getExplanation(),
                        q.getCorrectText(),
                        q.getPoints(),
                        q.getSortOrder(),
                        q.getQuestionType() == QuestionType.FILL_BLANK
                                ? List.of()
                                : optionRepository.findByQuestionIdOrderBySortOrderAsc(q.getId()).stream()
                                        .map(opt -> new InstructorOptionDto(
                                                opt.getId(),
                                                opt.getOptionText(),
                                                opt.isCorrect(),
                                                opt.getSortOrder()
                                        ))
                                        .toList()
                ))
                .toList();

        return new InstructorQuizDetailDto(
                quiz.getId(),
                course.getId(),
                course.getTitle(),
                quiz.getModule() == null ? null : quiz.getModule().getId(),
                quiz.getTitle(),
                quiz.getInstructions(),
                quiz.getPassingScore(),
                quiz.getTimeLimitMinutes(),
                quiz.getXpReward(),
                quiz.isPublished(),
                quiz.getCreatedAt(),
                questions
        );
    }

    @Transactional
    public QuizSummaryDto createQuiz(User actor, UUID courseId, CreateQuizRequest request) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found."));
        verifyOwnershipOrAdmin(actor, course);

        CourseModule module = null;
        if (request.moduleId() != null) {
            module = moduleRepository.findById(request.moduleId())
                    .orElseThrow(() -> new ResourceNotFoundException("Module not found."));
            if (!module.getCourse().getId().equals(course.getId())) {
                throw new IllegalArgumentException("Module does not belong to this course.");
            }
        }

        validateQuestions(request.questions());

        Quiz quiz = new Quiz();
        quiz.setCourse(course);
        quiz.setModule(module);
        quiz.setTitle(request.title().trim());
        quiz.setInstructions(request.instructions() == null ? null : request.instructions().trim());
        quiz.setPassingScore(request.passingScore());
        quiz.setTimeLimitMinutes(request.timeLimitMinutes());
        quiz.setXpReward(request.xpReward());
        quiz.setPublished(request.published());
        quiz = quizRepository.save(quiz);

        for (CreateQuestionRequest qReq : request.questions()) {
            QuizQuestion question = new QuizQuestion();
            question.setQuiz(quiz);
            question.setQuestionType(qReq.questionType());
            question.setPrompt(qReq.prompt().trim());
            question.setExplanation(qReq.explanation() == null ? null : qReq.explanation().trim());
            question.setCorrectText(qReq.questionType() == QuestionType.FILL_BLANK ? qReq.correctText().trim() : null);
            question.setPoints(qReq.points());
            question.setSortOrder(qReq.sortOrder());
            question = questionRepository.save(question);

            if (qReq.questionType() != QuestionType.FILL_BLANK && qReq.options() != null) {
                for (CreateOptionRequest oReq : qReq.options()) {
                    QuizOption option = new QuizOption();
                    option.setQuestion(question);
                    option.setOptionText(oReq.optionText().trim());
                    option.setCorrect(oReq.correct());
                    option.setSortOrder(oReq.sortOrder());
                    optionRepository.save(option);
                }
            }
        }

        return new QuizSummaryDto(
                quiz.getId(),
                course.getId(),
                module == null ? null : module.getId(),
                quiz.getTitle(),
                quiz.getInstructions(),
                quiz.getPassingScore(),
                quiz.getTimeLimitMinutes(),
                quiz.getXpReward(),
                request.questions().size(),
                false,
                0,
                false
        );
    }

    private void validateQuestions(List<CreateQuestionRequest> questions) {
        for (CreateQuestionRequest q : questions) {
            if (q.questionType() == QuestionType.FILL_BLANK) {
                if (q.correctText() == null || q.correctText().isBlank()) {
                    throw new IllegalArgumentException("Fill-in-the-blank questions require a non-empty correctText.");
                }
            } else if (q.questionType() == QuestionType.TRUE_FALSE) {
                if (q.options() == null || q.options().size() != 2) {
                    throw new IllegalArgumentException("True/False questions must have exactly 2 options.");
                }
                long correctCount = q.options().stream().filter(CreateOptionRequest::correct).count();
                if (correctCount != 1) {
                    throw new IllegalArgumentException("True/False questions must have exactly 1 correct option.");
                }
            } else if (q.questionType() == QuestionType.MULTIPLE_CHOICE) {
                if (q.options() == null || q.options().size() < 2) {
                    throw new IllegalArgumentException("Multiple choice questions must have at least 2 options.");
                }
                long correctCount = q.options().stream().filter(CreateOptionRequest::correct).count();
                if (correctCount != 1) {
                    throw new IllegalArgumentException("Multiple choice questions must have exactly 1 correct option.");
                }
            }
        }
    }

    private AttemptResultDto buildResultDto(
            QuizAttempt attempt,
            Quiz quiz,
            List<QuizQuestion> questions,
            List<QuizAnswer> answers
    ) {
        Map<UUID, QuizAnswer> answerByQuestion = answers.stream()
                .collect(Collectors.toMap(a -> a.getQuestion().getId(), Function.identity(), (a, b) -> a));

        List<QuestionResultDto> questionResults = new ArrayList<>();
        for (QuizQuestion q : questions) {
            QuizAnswer ans = answerByQuestion.get(q.getId());
            List<QuizOption> options = q.getQuestionType() == QuestionType.FILL_BLANK
                    ? List.of()
                    : optionRepository.findByQuestionIdOrderBySortOrderAsc(q.getId());

            String correctDisplay = q.getQuestionType() == QuestionType.FILL_BLANK
                    ? q.getCorrectText()
                    : options.stream().filter(QuizOption::isCorrect).map(QuizOption::getOptionText).findFirst().orElse("");

            questionResults.add(new QuestionResultDto(
                    q.getId(),
                    q.getQuestionType(),
                    q.getPrompt(),
                    ans == null || ans.getSelectedOption() == null ? null : ans.getSelectedOption().getId(),
                    ans == null || ans.getSelectedOption() == null ? null : ans.getSelectedOption().getOptionText(),
                    ans == null ? null : ans.getTextAnswer(),
                    correctDisplay,
                    ans != null && ans.isCorrect(),
                    q.getExplanation()
            ));
        }

        return new AttemptResultDto(
                attempt.getId(),
                quiz.getId(),
                quiz.getCourse().getId(),
                quiz.getTitle(),
                attempt.getTotalQuestions(),
                attempt.getCorrectAnswers(),
                attempt.getScorePercent(),
                quiz.getPassingScore(),
                attempt.isPassed(),
                attempt.getTimeTakenSeconds(),
                attempt.getXpAwarded(),
                attempt.getStartedAt(),
                attempt.getSubmittedAt(),
                questionResults
        );
    }

    private QuizSummaryDto toSummary(UUID userId, Quiz quiz) {
        int qCount = questionRepository.countByQuizId(quiz.getId());
        boolean passedBefore = attemptRepository.existsByUserIdAndQuizIdAndPassedTrueAndSubmittedAtIsNotNull(userId, quiz.getId());
        int attemptCount = attemptRepository.findByUserIdAndQuizIdAndSubmittedAtIsNotNullOrderBySubmittedAtDesc(userId, quiz.getId()).size();
        boolean hasOpen = attemptRepository.findFirstByUserIdAndQuizIdAndSubmittedAtIsNullOrderByStartedAtAsc(userId, quiz.getId()).isPresent();

        return new QuizSummaryDto(
                quiz.getId(),
                quiz.getCourse().getId(),
                quiz.getModule() == null ? null : quiz.getModule().getId(),
                quiz.getTitle(),
                quiz.getInstructions(),
                quiz.getPassingScore(),
                quiz.getTimeLimitMinutes(),
                quiz.getXpReward(),
                qCount,
                passedBefore,
                attemptCount,
                hasOpen
        );
    }

    private Quiz requirePublishedQuizAndCourse(UUID quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .filter(Quiz::isPublished)
                .orElseThrow(() -> new ResourceNotFoundException("Published quiz not found."));
        if (quiz.getCourse().getStatus() != CourseStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Published course not found for this quiz.");
        }
        return quiz;
    }

    private void requireEnrollment(UUID userId, UUID courseId) {
        if (!enrollmentRepository.existsByUserIdAndCourseId(userId, courseId)) {
            throw new AccessDeniedException("Please enroll in this course before accessing its quizzes.");
        }
    }

    private void verifyOwnershipOrAdmin(User actor, Course course) {
        boolean isAdmin = actor.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ADMIN);
        if (!isAdmin && !course.getInstructor().getId().equals(actor.getId())) {
            throw new AccessDeniedException("You do not own this course.");
        }
    }
}
