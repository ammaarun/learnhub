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
  enrolledCourses: Array<{ id: string; title: string; progressPercent: number }>;
  recentActivity: Array<{ id: string; label: string; timestamp: string }>;
  earnedBadges: Array<{ id: string; title: string; description: string }>;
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
