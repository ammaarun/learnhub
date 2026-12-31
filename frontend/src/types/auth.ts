export type UserRole = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';

export interface UserSummary {
  id: string;
  email: string;
  fullName: string;
  bio: string | null;
  avatarUrl: string | null;
  active: boolean;
  roles: UserRole[];
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserSummary;
}

export interface EarnedBadge {
  id: string;
  code: string;
  title: string;
  description: string;
  iconName: string | null;
  xpReward: number;
  earnedAt: string;
}

export interface ActivityItem {
  id: string;
  type: 'ENROLLMENT' | 'LESSON_COMPLETED' | 'QUIZ_SUBMITTED' | 'COURSE_COMPLETED' | 'BADGE';
  label: string;
  timestamp: string;
}

export interface DashboardEnrollment {
  enrollmentId: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  categoryName: string;
  difficulty: string;
  progressPercent: number;
  status: string;
  enrolledAt: string;
  completedAt: string | null;
}

export interface StudentDashboardData {
  profile: UserSummary;
  stats: {
    totalXp: number;
    currentStreak: number;
    longestStreak: number;
    dailyGoalMinutes: number;
    enrolledCourses: number;
    completedCourses: number;
    completedLessons: number;
    quizAttempts: number;
    badgesEarned: number;
  };
  enrolledCourses: DashboardEnrollment[];
  completedCourses: DashboardEnrollment[];
  recentActivity: ActivityItem[];
  earnedBadges: EarnedBadge[];
}

export interface InstructorDashboardData {
  profile: UserSummary;
  stats: {
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    completedEnrollments: number;
  };
  courses: Array<{ id: string; title: string; status: string }>;
}

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalStudents: number;
    totalInstructors: number;
    totalAdmins: number;
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    totalQuizAttempts: number;
  };
}

export interface PagedUsersResponse {
  items: UserSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
