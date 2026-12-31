package com.learnhub.quiz;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class QuizDtos {

    private QuizDtos() {
    }

    // ---- Student: Quiz List Summary ----
    public record QuizSummaryDto(
            UUID id,
            UUID courseId,
            UUID moduleId,
            String title,
            String instructions,
            int passingScore,
            Integer timeLimitMinutes,
            int xpReward,
            int questionCount,
            boolean passedBefore,
            int attemptCount,
            boolean hasOpenAttempt
    ) {
    }

    // ---- Student: Take Quiz DTOs (NEVER include isCorrect, correctText, or explanation!) ----
    public record TakeOptionDto(UUID id, String optionText, int sortOrder) {
    }

    public record TakeQuestionDto(
            UUID id,
            QuestionType questionType,
            String prompt,
            int points,
            int sortOrder,
            List<TakeOptionDto> options
    ) {
    }

    public record StartAttemptResponse(
            UUID attemptId,
            UUID quizId,
            UUID courseId,
            String title,
            String instructions,
            int passingScore,
            Integer timeLimitMinutes,
            int xpReward,
            Instant startedAt,
            List<TakeQuestionDto> questions
    ) {
    }

    // ---- Student: Submit Quiz Request ----
    public record AnswerSubmission(
            @NotNull UUID questionId,
            UUID selectedOptionId,
            @Size(max = 500) String textAnswer
    ) {
    }

    public record SubmitAttemptRequest(
            @NotNull List<@Valid AnswerSubmission> answers
    ) {
    }

    // ---- Student: Result & History DTOs (explanations & correct answers ONLY after submission) ----
    public record QuestionResultDto(
            UUID questionId,
            QuestionType questionType,
            String prompt,
            UUID selectedOptionId,
            String selectedOptionText,
            String textAnswer,
            String correctAnswerDisplay,
            boolean correct,
            String explanation
    ) {
    }

    public record AttemptResultDto(
            UUID attemptId,
            UUID quizId,
            UUID courseId,
            String quizTitle,
            int totalQuestions,
            int correctAnswers,
            BigDecimal scorePercent,
            int passingScore,
            boolean passed,
            int timeTakenSeconds,
            int xpAwarded,
            Instant startedAt,
            Instant submittedAt,
            List<QuestionResultDto> answers
    ) {
    }

    public record AttemptHistoryItemDto(
            UUID attemptId,
            int totalQuestions,
            int correctAnswers,
            BigDecimal scorePercent,
            boolean passed,
            int timeTakenSeconds,
            int xpAwarded,
            Instant startedAt,
            Instant submittedAt
    ) {
    }

    // ---- Instructor: Create Quiz Request ----
    public record CreateOptionRequest(
            @NotBlank @Size(max = 500) String optionText,
            boolean correct,
            int sortOrder
    ) {
    }

    public record CreateQuestionRequest(
            @NotNull QuestionType questionType,
            @NotBlank @Size(max = 2000) String prompt,
            @Size(max = 2000) String explanation,
            @Size(max = 500) String correctText,
            @Min(1) @Max(100) int points,
            int sortOrder,
            List<@Valid CreateOptionRequest> options
    ) {
    }

    public record CreateQuizRequest(
            UUID moduleId,
            @NotBlank @Size(min = 3, max = 200) String title,
            @Size(max = 2000) String instructions,
            @Min(0) @Max(100) int passingScore,
            @Min(1) @Max(240) Integer timeLimitMinutes,
            @Min(0) @Max(500) int xpReward,
            boolean published,
            @NotEmpty List<@Valid CreateQuestionRequest> questions
    ) {
    }

    // ---- Instructor: List & View Quiz DTOs ----
    public record InstructorQuizSummaryDto(
            UUID id,
            UUID courseId,
            UUID moduleId,
            String title,
            String instructions,
            int passingScore,
            Integer timeLimitMinutes,
            int xpReward,
            boolean published,
            int questionCount,
            Instant createdAt
    ) {
    }

    public record InstructorOptionDto(
            UUID id,
            String optionText,
            boolean correct,
            int sortOrder
    ) {
    }

    public record InstructorQuestionDto(
            UUID id,
            QuestionType questionType,
            String prompt,
            String explanation,
            String correctText,
            int points,
            int sortOrder,
            List<InstructorOptionDto> options
    ) {
    }

    public record InstructorQuizDetailDto(
            UUID id,
            UUID courseId,
            String courseTitle,
            UUID moduleId,
            String title,
            String instructions,
            int passingScore,
            Integer timeLimitMinutes,
            int xpReward,
            boolean published,
            Instant createdAt,
            List<InstructorQuestionDto> questions
    ) {
    }
}
