export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type LessonType = 'TEXT' | 'INTERACTIVE' | 'VIDEO_RESOURCE';
export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'DROPPED';

export interface CoursePreview {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  difficulty: DifficultyLevel;
  durationHours: number;
  lessonCount: number;
  moduleCount: number;
  instructorName: string;
  accentGradient: string;
  badgeColor: string;
  highlights: string[];
  tags: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  course: string;
  initials: string;
  avatarBg: string;
}

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  iconName: string | null;
}

export interface CourseSummaryDto {
  id: string;
  slug: string;
  title: string;
  description: string;
  categoryName: string;
  categorySlug: string;
  difficulty: DifficultyLevel;
  status: CourseStatus;
  estimatedHours: number;
  instructorName: string;
  moduleCount: number;
  lessonCount: number;
  publishedAt: string | null;
}

export interface LessonOutlineDto {
  id: string;
  title: string;
  lessonType: LessonType;
  durationMinutes: number;
  xpReward: number;
  sortOrder: number;
}

export interface ModuleOutlineDto {
  id: string;
  title: string;
  description: string | null;
  sortOrder: number;
  lessons: LessonOutlineDto[];
}

export interface CourseDetailDto {
  summary: CourseSummaryDto;
  modules: ModuleOutlineDto[];
}

export interface EnrollmentDto {
  enrollmentId: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  categoryName: string;
  difficulty: DifficultyLevel;
  progressPercent: number;
  status: EnrollmentStatus;
  enrolledAt: string;
  completedAt: string | null;
}

export interface LessonPlayerDto {
  id: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  contentMarkdown: string;
  lessonType: LessonType;
  durationMinutes: number;
  xpReward: number;
  sortOrder: number;
  resourceUrl: string | null;
  completed: boolean;
}

export interface CourseLearningDto {
  course: CourseSummaryDto;
  enrollment: EnrollmentDto;
  lessons: LessonPlayerDto[];
}

export interface LessonCompletionResponse {
  lessonId: string;
  alreadyCompleted: boolean;
  xpAwarded: number;
  totalXp: number;
  currentStreak: number;
  progressPercent: number;
  enrollmentStatus: EnrollmentStatus;
}

export interface PagedCoursesResponse {
  items: CourseSummaryDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
