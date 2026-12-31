package com.learnhub.quiz;

import com.learnhub.auth.AuthService;
import com.learnhub.quiz.QuizDtos.CreateQuizRequest;
import com.learnhub.quiz.QuizDtos.QuizSummaryDto;
import com.learnhub.user.User;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/instructor")
public class InstructorQuizController {

    private final AuthService authService;
    private final QuizService quizService;

    public InstructorQuizController(AuthService authService, QuizService quizService) {
        this.authService = authService;
        this.quizService = quizService;
    }

    @PostMapping("/courses/{courseId}/quizzes")
    public ResponseEntity<QuizSummaryDto> createQuiz(
            Authentication authentication,
            @PathVariable UUID courseId,
            @Valid @RequestBody CreateQuizRequest request
    ) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(quizService.createQuiz(actor, courseId, request));
    }
}
