package com.learnhub.course;

import com.learnhub.auth.AuthService;
import com.learnhub.course.CourseDtos.CourseLearningDto;
import com.learnhub.course.CourseDtos.EnrollmentDto;
import com.learnhub.course.CourseDtos.LessonCompletionResponse;
import com.learnhub.user.User;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student")
public class StudentCourseController {

    private final AuthService authService;
    private final CourseService courseService;

    public StudentCourseController(AuthService authService, CourseService courseService) {
        this.authService = authService;
        this.courseService = courseService;
    }

    @GetMapping("/courses")
    public ResponseEntity<List<EnrollmentDto>> myCourses(Authentication authentication) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.getStudentEnrollments(student));
    }

    @PostMapping("/courses/{courseId}/enroll")
    public ResponseEntity<EnrollmentDto> enroll(
            Authentication authentication,
            @PathVariable UUID courseId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.enrollStudent(student, courseId));
    }

    @GetMapping("/courses/{courseId}/learn")
    public ResponseEntity<CourseLearningDto> learnCourse(
            Authentication authentication,
            @PathVariable UUID courseId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.getCourseLearningData(student, courseId));
    }

    @PostMapping("/lessons/{lessonId}/complete")
    public ResponseEntity<LessonCompletionResponse> completeLesson(
            Authentication authentication,
            @PathVariable UUID lessonId
    ) {
        User student = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.completeLesson(student, lessonId));
    }
}
