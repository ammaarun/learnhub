package com.learnhub.course;

import com.learnhub.auth.AuthService;
import com.learnhub.course.CourseDtos.CourseSummaryDto;
import com.learnhub.course.CourseDtos.CreateCourseRequest;
import com.learnhub.course.CourseDtos.CreateLessonRequest;
import com.learnhub.course.CourseDtos.CreateModuleRequest;
import com.learnhub.course.CourseDtos.LessonOutlineDto;
import com.learnhub.course.CourseDtos.ModuleOutlineDto;
import com.learnhub.user.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/instructor")
public class InstructorCourseController {

    private final AuthService authService;
    private final CourseService courseService;

    public InstructorCourseController(AuthService authService, CourseService courseService) {
        this.authService = authService;
        this.courseService = courseService;
    }

    @GetMapping("/courses")
    public ResponseEntity<List<CourseSummaryDto>> listCourses(Authentication authentication) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.getInstructorCourses(actor));
    }

    @PostMapping("/courses")
    public ResponseEntity<CourseSummaryDto> createCourse(
            Authentication authentication,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(courseService.createCourse(actor, request));
    }

    @PatchMapping("/courses/{courseId}/status")
    public ResponseEntity<CourseSummaryDto> updateStatus(
            Authentication authentication,
            @PathVariable UUID courseId,
            @RequestParam CourseStatus status
    ) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.ok(courseService.updateCourseStatus(actor, courseId, status));
    }

    @PostMapping("/courses/{courseId}/modules")
    public ResponseEntity<ModuleOutlineDto> addModule(
            Authentication authentication,
            @PathVariable UUID courseId,
            @Valid @RequestBody CreateModuleRequest request
    ) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(courseService.addModule(actor, courseId, request));
    }

    @PostMapping("/modules/{moduleId}/lessons")
    public ResponseEntity<LessonOutlineDto> addLesson(
            Authentication authentication,
            @PathVariable UUID moduleId,
            @Valid @RequestBody CreateLessonRequest request
    ) {
        User actor = authService.findAuthenticatedUser(authentication);
        return ResponseEntity.status(HttpStatus.CREATED).body(courseService.addLesson(actor, moduleId, request));
    }
}
