import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Sparkles, Target } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { apiRequest } from '../../lib/api';
import { StudentDashboardData } from '../../types/auth';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

interface EnrolledItem {
  enrollmentId?: string;
  courseId?: string;
  id?: string;
  courseTitle?: string;
  title?: string;
  categoryName?: string;
  progressPercent: number;
  status?: string;
}

export function StudentDashboardPage() {
  const { user, accessToken } = useAuth();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<StudentDashboardData>('/student/dashboard', {}, accessToken)
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const stats = data?.stats;
  const enrolled = (data?.enrolledCourses ?? []) as unknown as EnrolledItem[];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="brand">Student Dashboard</Badge>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {data?.profile.fullName ?? user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All metrics below are loaded live from PostgreSQL via <code className="font-mono text-xs">/api/student/dashboard</code>.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/profile">
            <Button variant="outline" size="sm">Edit Profile</Button>
          </Link>
          <Link to="/courses">
            <Button variant="primary" size="sm">Browse Courses</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total XP</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">{stats?.totalXp ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">Server-verified points</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Learning Streak</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats ? `${stats.currentStreak}d` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Longest: {stats?.longestStreak ?? 0} days</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lessons Completed</span>
            <CheckCircle2 className="h-4 w-4 text-accent-500" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats?.completedLessons ?? '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Across {stats?.enrolledCourses ?? 0} enrolled courses</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Badges Earned</span>
            <Award className="h-4 w-4 text-brand-500" />
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats?.badgesEarned ?? '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Quiz attempts: {stats?.quizAttempts ?? 0}</p>
        </Card>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Continue Learning</h2>
            <BookOpen className="h-5 w-5 text-brand-500" />
          </div>

          {enrolled.length === 0 ? (
            <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center dark:bg-slate-800/60">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You haven&apos;t enrolled in a course yet.
              </p>
              <Link to="/courses" className="mt-4 inline-block">
                <Button size="sm">
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {enrolled.map((item) => {
                const courseId = item.courseId ?? item.id ?? '';
                const pct = Math.round(Number(item.progressPercent ?? 0));
                return (
                  <div
                    key={item.enrollmentId ?? courseId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {item.courseTitle ?? item.title}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <Link to={`/learn/${courseId}`}>
                      <Button size="sm" variant={pct >= 100 ? 'outline' : 'primary'}>
                        {pct >= 100 ? 'Review' : 'Resume'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Daily Learning Goal</h2>
            <Target className="h-5 w-5 text-accent-500" />
          </div>
          <p className="mt-4 text-3xl font-extrabold text-accent-600 dark:text-accent-400">
            {stats?.dailyGoalMinutes ?? 20} min/day
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Complete interactive lessons to grow your streak and earn XP automatically.
          </p>
        </Card>
      </div>
    </section>
  );
}
