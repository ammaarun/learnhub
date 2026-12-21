package com.learnhub.course;

import com.learnhub.course.CourseDtos.CategoryDto;
import com.learnhub.course.CourseDtos.CourseDetailDto;
import com.learnhub.course.CourseDtos.CourseSummaryDto;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicCourseController {

    private final CourseService courseService;

    public PublicCourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryDto>> listCategories() {
        return ResponseEntity.ok(courseService.listCategories());
    }

    @GetMapping("/courses")
    public ResponseEntity<Map<String, Object>> listCourses(
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "") String category,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        Page<CourseSummaryDto> result = courseService.searchPublishedCourses(
                search.trim(), category.trim(), difficulty, page, size);

        return ResponseEntity.ok(Map.of(
                "items", result.getContent(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "totalPages", result.getTotalPages()
        ));
    }

    @GetMapping("/courses/{slug}")
    public ResponseEntity<CourseDetailDto> getCourseBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(courseService.getPublishedCourseBySlug(slug));
    }
}
