import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  History,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { AttemptResultDto } from '../../types/quiz';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function QuizResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { accessToken } = useAuth();
  const [result, setResult] = useState<AttemptResultDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    let active = true;
    apiRequest<AttemptResultDto>(`/student/attempts/${attemptId}`, {}, accessToken)
      .then((payload) => {
        if (active) setResult(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load result.');
      });
    return () => {
      active = false;
    };
  }, [accessToken, attemptId]);

  if (error) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <p className="mt-3 text-sm text-rose-600">{error}</p>
          <Link to="/dashboard/student" className="mt-4 inline-block">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </Card>
      </section>
    );
  }

  if (!result) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to={`/learn/${result.courseId}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Course
      </Link>

      <Card className="mt-4 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Badge variant={result.passed ? 'accent' : 'gold'}>
              {result.passed ? 'Passed' : 'Not Passed'}
            </Badge>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {result.quizTitle}
            </h1>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-4xl font-extrabold text-brand-700 dark:text-brand-300">
              {Math.round(Number(result.scorePercent))}%
            </p>
            <p className="text-xs text-slate-500">Passing score: {result.passingScore}%</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 text-sm dark:border-slate-800 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Correct</p>
            <p className="font-bold text-slate-900 dark:text-white">
              {result.correctAnswers} / {result.totalQuestions}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Incorrect</p>
            <p className="font-bold text-slate-900 dark:text-white">
              {result.totalQuestions - result.correctAnswers}
            </p>
          </div>
          <div>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" /> Time Taken
            </p>
            <p className="font-bold text-slate-900 dark:text-white">{result.timeTakenSeconds}s</p>
          </div>
          <div>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" /> XP Awarded
            </p>
            <p className="font-bold text-amber-600 dark:text-amber-400">+{result.xpAwarded} XP</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link to={`/quizzes/${result.quizId}/history`}>
            <Button variant="outline" size="sm">
              <History className="h-4 w-4" />
              View Attempt History
            </Button>
          </Link>
          <Link to={`/quizzes/${result.quizId}/take`}>
            <Button variant="primary" size="sm">Retake Quiz</Button>
          </Link>
        </div>
      </Card>

      <h2 className="mt-8 text-lg font-bold text-slate-900 dark:text-white">Answer Review</h2>
      <div className="mt-4 space-y-4">
        {result.answers.map((ans, idx) => (
          <Card key={ans.questionId} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {idx + 1}. {ans.prompt}
              </p>
              {ans.correct ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
              )}
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              <strong>Your answer:</strong>{' '}
              {ans.questionType === 'FILL_BLANK'
                ? ans.textAnswer || '(blank)'
                : ans.selectedOptionText || '(unanswered)'}
            </p>
            {!ans.correct && (
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                <strong>Correct answer:</strong> {ans.correctAnswerDisplay}
              </p>
            )}
            {ans.explanation && (
              <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                {ans.explanation}
              </p>
            )}
          </Card>
        ))}
      </div>
    </section>
  );
}
