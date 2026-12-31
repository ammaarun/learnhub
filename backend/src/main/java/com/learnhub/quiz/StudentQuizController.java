package com.learnhub.quiz;

import com.learnhub.auth.AuthService;
import com.learnhub.quiz.QuizDtos.AttemptHistoryItemDto;
import com.learnhub.quiz.QuizDtos.AttemptResultDto;
import com.learnhub.quiz.QuizDtos.QuizSummaryDto;
import com.learnhub.quiz.QuizDtos.StartAttemptResponse;
import com.learnhub.quiz.QuizDtos.SubmitAttemptRequest;
import com.learnhub.user.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student")
public class StudentQuizController {

    private final AuthService authService;
    private final QuizService quizService;

    public StudentQuizController(AuthService authService, QuizService quizService) {
        this.authService = authService;
        this.quizService = quizService;
    }

    @GetMapping("/courses/{courseId}/quizzes")
    public ResponseEntity<List<QuizSummaryDto>> listCourseQuizzes(
            Authentication authentication,
            @PathVariable UUID courseId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(quizService.listCourseQuizzesForStudent(student, courseId));
    }

    @PostMapping("/quizzes/{quizId}/attempts")
    public ResponseEntity<StartAttemptResponse> startAttempt(
            Authentication authentication,
            @PathVariable UUID quizId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(quizService.startAttempt(student, quizId));
    }

    @PostMapping("/attempts/{attemptId}/submit")
    public ResponseEntity<AttemptResultDto> submitAttempt(
            Authentication authentication,
            @PathVariable UUID attemptId,
            @Valid @RequestBody SubmitAttemptRequest request
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(quizService.submitAttempt(student, attemptId, request));
    }

    @GetMapping("/quizzes/{quizId}/attempts")
    public ResponseEntity<List<AttemptHistoryItemDto>> attemptHistory(
            Authentication authentication,
            @PathVariable UUID quizId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(quizService.getAttemptHistory(student, quizId));
    }

    @GetMapping("/attempts/{attemptId}")
    public ResponseEntity<AttemptResultDto> attemptResult(
            Authentication authentication,
            @PathVariable UUID attemptId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(quizService.getAttemptResult(student, attemptId));
    }
}
