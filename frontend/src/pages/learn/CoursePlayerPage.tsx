import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ExternalLink,
  Flame,
  History,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { CourseLearningDto, LessonCompletionResponse } from '../../types/course';
import { CertificateDto } from '../../types/certificate';
import { QuizSummaryDto } from '../../types/quiz';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function CoursePlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { accessToken } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState<CourseLearningDto | null>(null);
  const [quizzes, setQuizzes] = useState<QuizSummaryDto[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [completing, setCompleting] = useState(false);
  const [claimingCert, setClaimingCert] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleOpenCertificate() {
    if (!courseId || claimingCert) return;
    setClaimingCert(true);
    setError(null);
    try {
      const cert = await apiRequest<CertificateDto>(
        `/student/courses/${courseId}/certificate`,
        { method: 'POST' },
        accessToken,
      );
      navigate(`/certificates/${cert.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open certificate.');
    } finally {
      setClaimingCert(false);
    }
  }

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    try {
      const payload = await apiRequest<CourseLearningDto>(
        `/student/courses/${courseId}/learn`,
        {},
        accessToken,
      );
      setData(payload);
      apiRequest<QuizSummaryDto[]>(`/student/courses/${courseId}/quizzes`, {}, accessToken)
        .then(setQuizzes)
        .catch(() => setQuizzes([]));
      const firstUnfinished = payload.lessons.findIndex((l) => !l.completed);
      if (firstUnfinished >= 0) {
        setActiveIndex(firstUnfinished);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load course lessons.');
    }
  }, [accessToken, courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  if (error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Cannot open course</h1>
          <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <Link to="/courses" className="mt-5 inline-block">
            <Button variant="outline">Browse Courses</Button>
          </Link>
        </Card>
      </section>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  const activeLesson = data.lessons[activeIndex];

  async function handleCompleteLesson() {
    if (!activeLesson) return;
    setCompleting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<LessonCompletionResponse>(
        `/student/lessons/${activeLesson.id}/complete`,
        { method: 'POST' },
        accessToken,
      );
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          enrollment: {
            ...prev.enrollment,
            progressPercent: res.progressPercent,
            status: res.enrollmentStatus,
          },
          lessons: prev.lessons.map((l) =>
            l.id === activeLesson.id ? { ...l, completed: true } : l,
          ),
        };
      });
      setFeedback(
        res.alreadyCompleted
          ? 'Lesson already completed.'
          : `Completed! Earned +${res.xpAwarded} XP (Total: ${res.totalXp} XP · Streak: ${res.currentStreak}d).`,
      );
      if (activeIndex < data!.lessons.length - 1) {
        setActiveIndex((idx) => idx + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark lesson complete.');
    } finally {
      setCompleting(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/dashboard/student"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            {data.course.title}
          </h1>
        </div>
        <div className="w-full sm:w-64">
          <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Course Progress</span>
            <span>{Math.round(Number(data.enrollment.progressPercent))}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all duration-300"
              style={{ width: `${Math.min(100, Number(data.enrollment.progressPercent))}%` }}
            />
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-accent-200 bg-accent-50 p-3.5 text-sm font-medium text-accent-800 dark:border-accent-700 dark:bg-accent-700/20 dark:text-accent-200">
          <Flame className="h-4 w-4 shrink-0 text-amber-500" />
          <span>{feedback}</span>
        </div>
      )}

      {data.enrollment.status === 'COMPLETED' && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-700/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            <Award className="h-5 w-5 text-amber-500" />
            <span>Course completed! Your official certificate is ready.</span>
          </div>
          <Button size="sm" disabled={claimingCert} onClick={handleOpenCertificate}>
            <Award className="h-4 w-4" />
            {claimingCert ? 'Opening...' : 'Claim / View Certificate'}
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar lesson list */}
        <Card className="h-fit overflow-hidden lg:col-span-4">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Lessons ({data.lessons.filter((l) => l.completed).length}/{data.lessons.length})
            </h2>
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.lessons.map((lesson, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left text-sm transition ${
                      isCurrent
                        ? 'bg-brand-50 text-brand-900 dark:bg-brand-900/40 dark:text-white'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {lesson.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-600 dark:text-accent-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{lesson.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {lesson.moduleTitle} &middot; {lesson.durationMinutes} min
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Active lesson reader */}
        <Card className="p-6 sm:p-8 lg:col-span-8">
          {activeLesson ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="brand">{activeLesson.lessonType}</Badge>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-3.5 w-3.5" />+{activeLesson.xpReward} XP
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
                {activeLesson.title}
              </h2>

              <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                {activeLesson.contentMarkdown}
              </div>

              {activeLesson.resourceUrl && (
                <a
                  href={activeLesson.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-brand-600 hover:bg-brand-50 dark:border-slate-700 dark:bg-slate-800 dark:text-brand-300"
                >
                  Open Learning Resource
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">
                <Button
                  variant="outline"
                  disabled={activeIndex === 0}
                  onClick={() => setActiveIndex((idx) => Math.max(0, idx - 1))}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>

                <Button
                  variant={activeLesson.completed ? 'secondary' : 'primary'}
                  disabled={completing}
                  onClick={handleCompleteLesson}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {completing
                    ? 'Saving...'
                    : activeLesson.completed
                      ? activeIndex < data.lessons.length - 1
                        ? 'Completed — Next Lesson'
                        : 'Lesson Completed'
                      : 'Complete Lesson & Earn XP'}
                </Button>

                <Button
                  variant="outline"
                  disabled={activeIndex >= data.lessons.length - 1}
                  onClick={() => setActiveIndex((idx) => Math.min(data.lessons.length - 1, idx + 1))}
                >
                  Next
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">No lessons have been added to this course yet.</p>
          )}
        </Card>
      </div>

      {quizzes.length > 0 && (
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Course Quizzes</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {quizzes.map((quiz) => (
              <Card key={quiz.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {quiz.title}
                    </h3>
                    <Badge variant={quiz.passedBefore ? 'accent' : 'gold'}>
                      {quiz.passedBefore ? 'Passed' : `+${quiz.xpReward} XP`}
                    </Badge>
                  </div>
                  {quiz.instructions && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                      {quiz.instructions}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {quiz.questionCount} questions &middot; Pass: {quiz.passingScore}%
                    {quiz.timeLimitMinutes ? ` · ${quiz.timeLimitMinutes} min limit` : ''}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/quizzes/${quiz.id}/take`}>
                    <Button size="sm">
                      {quiz.hasOpenAttempt ? 'Resume Quiz' : quiz.attemptCount > 0 ? 'Retake Quiz' : 'Start Quiz'}
                    </Button>
                  </Link>
                  {quiz.attemptCount > 0 && (
                    <Link to={`/quizzes/${quiz.id}/history`}>
                      <Button variant="outline" size="sm">
                        <History className="h-3.5 w-3.5" />
                        History ({quiz.attemptCount})
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
