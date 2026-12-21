import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../lib/auth';
import { CourseDetailDto, EnrollmentDto } from '../types/course';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, accessToken } = useAuth();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<CourseDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<CourseDetailDto>(`/public/courses/${slug}`)
      .then((payload) => {
        if (active) setDetail(payload);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load course details.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleEnroll() {
    if (!detail) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setEnrolling(true);
    setError(null);
    try {
      await apiRequest<EnrollmentDto>(
        `/student/courses/${detail.summary.id}/enroll`,
        { method: 'POST' },
        accessToken,
      );
      navigate(`/learn/${detail.summary.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enrollment failed.');
    } finally {
      setEnrolling(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (!detail) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16">
        <Card className="p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Course unavailable</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {error ?? 'Start the Spring Boot backend to load full live course details and syllabus.'}
          </p>
          <Link to="/courses" className="mt-5 inline-block">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Courses
            </Button>
          </Link>
        </Card>
      </section>
    );
  }

  const { summary, modules } = detail;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="brand">{summary.categoryName}</Badge>
            <Badge variant="accent">{summary.difficulty}</Badge>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {summary.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {summary.description}
          </p>
          <p className="mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
            Instructor: <span className="text-slate-800 dark:text-slate-200">{summary.instructorName}</span>
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="mt-10">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Course Syllabus</h2>
            <div className="mt-4 space-y-4">
              {modules.map((module) => (
                <Card key={module.id} className="overflow-hidden">
                  <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="font-bold text-slate-900 dark:text-white">{module.title}</h3>
                    {module.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {module.description}
                      </p>
                    )}
                  </div>
                  <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                    {module.lessons.map((lesson) => (
                      <li key={lesson.id} className="flex items-center justify-between px-5 py-3 text-sm">
                        <span className="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-200">
                          <Play className="h-3.5 w-3.5 text-brand-500" />
                          {lesson.title}
                        </span>
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span>{lesson.durationMinutes} min</span>
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            +{lesson.xpReward} XP
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
              {modules.length === 0 && (
                <Card className="p-6 text-sm text-slate-500">
                  No modules published in this course yet.
                </Card>
              )}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <Card className="sticky top-24 p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Start Learning</h2>
            <div className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-500" /> Modules
                </span>
                <span className="font-semibold">{summary.moduleCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-accent-500" /> Lessons
                </span>
                <span className="font-semibold">{summary.lessonCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500" /> Duration
                </span>
                <span className="font-semibold">{summary.estimatedHours} hrs</span>
              </div>
            </div>

            <Button onClick={handleEnroll} disabled={enrolling} className="mt-6 w-full" size="lg">
              {enrolling ? 'Enrolling...' : user ? 'Enroll & Start Course' : 'Sign In to Enroll'}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Progress &amp; XP saved in PostgreSQL
            </p>
          </Card>
        </aside>
      </div>
    </section>
  );
}
