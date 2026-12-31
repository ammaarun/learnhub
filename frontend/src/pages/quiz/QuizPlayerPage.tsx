import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, Send, Sparkles } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { AttemptResultDto, StartAttemptResponse } from '../../types/quiz';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export function QuizPlayerPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { accessToken } = useAuth();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState<StartAttemptResponse | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!quizId) return;
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<StartAttemptResponse>(
      `/student/quizzes/${quizId}/attempts`,
      { method: 'POST' },
      accessToken,
    )
      .then((payload) => {
        if (active) setAttempt(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to start quiz.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accessToken, quizId]);

  async function handleSubmit() {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const answers = attempt.questions.map((q) => ({
        questionId: q.id,
        selectedOptionId: q.questionType === 'FILL_BLANK' ? null : (selectedOptions[q.id] ?? null),
        textAnswer: q.questionType === 'FILL_BLANK' ? (textAnswers[q.id] ?? '') : null,
      }));
      const result = await apiRequest<AttemptResultDto>(
        `/student/attempts/${attempt.attemptId}/submit`,
        {
          method: 'POST',
          body: JSON.stringify({ answers }),
        },
        accessToken,
      );
      navigate(`/attempts/${result.attemptId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit quiz.');
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (!attempt) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <Card className="p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Cannot start quiz</h1>
          <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{error ?? 'Quiz not found.'}</p>
          <Link to="/dashboard/student" className="mt-5 inline-block">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to={`/learn/${attempt.courseId}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Course
      </Link>

      <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Badge variant="brand">Quiz Assessment</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {attempt.title}
          </h1>
          {attempt.instructions && (
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{attempt.instructions}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <Badge variant="neutral">Pass: {attempt.passingScore}%</Badge>
          {attempt.timeLimitMinutes && (
            <Badge variant="accent">
              <Clock className="h-3.5 w-3.5" />
              {attempt.timeLimitMinutes} min limit
            </Badge>
          )}
          <Badge variant="gold">
            <Sparkles className="h-3.5 w-3.5" />+{attempt.xpReward} XP (first pass)
          </Badge>
        </div>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 space-y-5">
        {attempt.questions.map((question, idx) => (
          <Card key={question.id} className="p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Question {idx + 1} of {attempt.questions.length}
              </span>
              <Badge variant="neutral" className="text-[11px]">
                {question.questionType.replace('_', ' ')} &middot; {question.points} pt
                {question.points > 1 ? 's' : ''}
              </Badge>
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              {question.prompt}
            </h2>

            {question.questionType === 'FILL_BLANK' ? (
              <input
                type="text"
                value={textAnswers[question.id] ?? ''}
                onChange={(e) =>
                  setTextAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                }
                placeholder="Type your answer..."
                disabled={submitting}
                className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            ) : (
              <div className="mt-4 space-y-2.5">
                {question.options.map((opt) => {
                  const chosen = selectedOptions[question.id] === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                        chosen
                          ? 'border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-900/40 dark:text-white'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={opt.id}
                        checked={chosen}
                        disabled={submitting}
                        onChange={() =>
                          setSelectedOptions((prev) => ({ ...prev, [question.id]: opt.id }))
                        }
                      />
                      <span>{opt.optionText}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-8 flex justify-end">
        <Button size="lg" onClick={handleSubmit} disabled={submitting}>
          <Send className="h-4 w-4" />
          {submitting ? 'Submitting & Grading...' : 'Submit Quiz'}
        </Button>
      </div>
    </section>
  );
}
