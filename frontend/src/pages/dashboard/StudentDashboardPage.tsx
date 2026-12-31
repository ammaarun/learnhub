import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { apiRequest } from '../../lib/api';
import { StudentDashboardData } from '../../types/auth';
import { CertificateDto } from '../../types/certificate';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

function renderBadgeIcon(iconName: string | null) {
  switch (iconName) {
    case 'Flame':
      return <Flame className="h-5 w-5 text-orange-500" />;
    case 'Trophy':
      return <Trophy className="h-5 w-5 text-amber-500" />;
    case 'ClipboardCheck':
      return <ClipboardCheck className="h-5 w-5 text-accent-600 dark:text-accent-400" />;
    case 'Sparkles':
      return <Sparkles className="h-5 w-5 text-brand-500" />;
    default:
      return <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  }
}

export function StudentDashboardPage() {
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingCourseId, setClaimingCourseId] = useState<string | null>(null);

  async function handleClaimCertificate(courseId: string) {
    setClaimingCourseId(courseId);
    setError(null);
    try {
      const cert = await apiRequest<CertificateDto>(
        `/student/courses/${courseId}/certificate`,
        { method: 'POST' },
        accessToken,
      );
      navigate(`/certificates/${cert.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to claim certificate.');
    } finally {
      setClaimingCourseId(null);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<StudentDashboardData>('/student/dashboard', {}, accessToken)
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken]);

  const stats = data?.stats;
  const enrolled = data?.enrolledCourses ?? [];
  const completedCourses = data?.completedCourses ?? [];
  const badges = data?.earnedBadges ?? [];
  const activity = data?.recentActivity ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="brand">Student Dashboard</Badge>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {data?.profile.fullName ?? user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All metrics, badges, and activity are loaded live from PostgreSQL.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/certificates">
            <Button variant="outline" size="sm">
              <Award className="h-4 w-4" />
              Certificates
            </Button>
          </Link>
          <Link to="/profile">
            <Button variant="outline" size="sm">Edit Profile</Button>
          </Link>
          <Link to="/courses">
            <Button variant="primary" size="sm">Browse Courses</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total XP</span>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">{stats?.totalXp ?? 0}</p>
              <p className="mt-1 text-xs text-slate-500">Server-verified points</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Learning Streak</span>
                <Flame className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.currentStreak ?? 0}d
              </p>
              <p className="mt-1 text-xs text-slate-500">Longest: {stats?.longestStreak ?? 0} days</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lessons Completed</span>
                <CheckCircle2 className="h-4 w-4 text-accent-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.completedLessons ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across {stats?.enrolledCourses ?? 0} enrolled courses</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Badges Earned</span>
                <Award className="h-4 w-4 text-brand-500" />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats?.badgesEarned ?? 0}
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
                    const pct = Math.round(Number(item.progressPercent ?? 0));
                    return (
                      <div
                        key={item.enrollmentId}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 dark:text-white">{item.courseTitle}</p>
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
                        <Link to={`/learn/${item.courseId}`}>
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
                Complete lessons and quizzes to grow your streak and unlock milestone badges.
              </p>
            </Card>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Earned Badges */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Earned Badges</h2>
                <Award className="h-5 w-5 text-amber-500" />
              </div>
              {badges.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  No badges yet. Complete your first lesson or pass a quiz to unlock your first achievement!
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {badges.map((badge) => (
                    <div
                      key={badge.id}
                      className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-slate-900">
                        {renderBadgeIcon(badge.iconName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{badge.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{badge.description}</p>
                        <p className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          +{badge.xpReward} XP
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Activity */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Activity</h2>
                <Activity className="h-5 w-5 text-brand-500" />
              </div>
              {activity.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  No recent activity yet. Your enrollments, lessons, quizzes, and badges will appear here.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {activity.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <span className="min-w-0 truncate font-medium text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500">
                        {new Date(item.timestamp).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {completedCourses.length > 0 && (
            <Card className="mt-6 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Completed Courses</h2>
                <Trophy className="h-5 w-5 text-amber-500" />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {completedCourses.map((course) => (
                  <div
                    key={course.enrollmentId}
                    className="flex flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-700/50 dark:bg-emerald-950/30"
                  >
                    <div>
                      <Badge variant="accent">Completed</Badge>
                      <p className="mt-2 font-bold text-slate-900 dark:text-white">{course.courseTitle}</p>
                      <p className="text-xs text-slate-500">{course.categoryName}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <Link to={`/learn/${course.courseId}`} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                        Review Course &rarr;
                      </Link>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={claimingCourseId === course.courseId}
                        onClick={() => handleClaimCertificate(course.courseId)}
                      >
                        <Award className="h-3.5 w-3.5" />
                        {claimingCourseId === course.courseId ? 'Loading...' : 'Certificate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </section>
  );
}
