import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { AttemptHistoryItemDto } from '../../types/quiz';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function QuizHistoryPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { accessToken } = useAuth();
  const [attempts, setAttempts] = useState<AttemptHistoryItemDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!quizId) return;
    let active = true;
    apiRequest<AttemptHistoryItemDto[]>(`/student/quizzes/${quizId}/attempts`, {}, accessToken)
      .then((payload) => {
        if (active) setAttempts(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load history.');
      });
    return () => {
      active = false;
    };
  }, [accessToken, quizId]);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to="/dashboard/student"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Quiz Attempt History
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Only your own submitted attempts are visible.
          </p>
        </div>
        {quizId && (
          <Link to={`/quizzes/${quizId}/take`}>
            <Button size="sm">Start / Retake Quiz</Button>
          </Link>
        )}
      </div>

      {error && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!attempts && !error ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
        </div>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Score</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">XP</th>
                  <th className="px-5 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {attempts?.map((a) => (
                  <tr key={a.attemptId}>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {new Date(a.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-semibold">
                      {a.correctAnswers}/{a.totalQuestions} ({Math.round(Number(a.scorePercent))}%)
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={a.passed ? 'accent' : 'gold'}>
                        {a.passed ? 'Passed' : 'Failed'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{a.timeTakenSeconds}s</td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                      +{a.xpAwarded}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/attempts/${a.attemptId}`}>
                        <Button variant="outline" size="sm">
                          Review <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
                {attempts && attempts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No submitted attempts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </section>
  );
}
