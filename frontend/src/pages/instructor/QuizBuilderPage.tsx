import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import {
  InstructorQuizDetailDto,
  InstructorQuizSummaryDto,
  QuestionType,
  QuizSummaryDto,
} from '../../types/quiz';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

interface OptionDraft {
  optionText: string;
  correct: boolean;
}

interface QuestionDraft {
  questionType: QuestionType;
  prompt: string;
  explanation: string;
  correctText: string;
  points: number;
  options: OptionDraft[];
}

function makeDefaultQuestion(type: QuestionType = 'MULTIPLE_CHOICE'): QuestionDraft {
  if (type === 'TRUE_FALSE') {
    return {
      questionType: 'TRUE_FALSE',
      prompt: '',
      explanation: '',
      correctText: '',
      points: 1,
      options: [
        { optionText: 'True', correct: true },
        { optionText: 'False', correct: false },
      ],
    };
  }
  if (type === 'FILL_BLANK') {
    return {
      questionType: 'FILL_BLANK',
      prompt: '',
      explanation: '',
      correctText: '',
      points: 1,
      options: [],
    };
  }
  return {
    questionType: 'MULTIPLE_CHOICE',
    prompt: '',
    explanation: '',
    correctText: '',
    points: 1,
    options: [
      { optionText: '', correct: true },
      { optionText: '', correct: false },
    ],
  };
}

export function QuizBuilderPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { accessToken } = useAuth();

  const [quizzes, setQuizzes] = useState<InstructorQuizSummaryDto[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<InstructorQuizDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [showBuilder, setShowBuilder] = useState(false);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('');
  const [xpReward, setXpReward] = useState(50);
  const [published, setPublished] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([makeDefaultQuestion('MULTIPLE_CHOICE')]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadQuizzes = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await apiRequest<InstructorQuizSummaryDto[]>(
        `/instructor/courses/${courseId}/quizzes`,
        {},
        accessToken,
      );
      setQuizzes(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quizzes for this course.');
    } finally {
      setLoading(false);
    }
  }, [accessToken, courseId]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  async function viewQuiz(quizId: string) {
    setLoadingDetail(true);
    setError(null);
    try {
      const detail = await apiRequest<InstructorQuizDetailDto>(
        `/instructor/quizzes/${quizId}`,
        {},
        accessToken,
      );
      setSelectedQuiz(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quiz details.');
    } finally {
      setLoadingDetail(false);
    }
  }

  function updateQuestion(index: number, patch: Partial<QuestionDraft>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }

  function changeQuestionType(index: number, nextType: QuestionType) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== index) return q;
        const fresh = makeDefaultQuestion(nextType);
        return { ...fresh, prompt: q.prompt, explanation: q.explanation, points: q.points };
      }),
    );
  }

  function addOption(qIndex: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIndex ? { ...q, options: [...q.options, { optionText: '', correct: false }] } : q,
      ),
    );
  }

  function removeOption(qIndex: number, oIndex: number) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length <= 2) return q;
        const nextOpts = q.options.filter((_, idx) => idx !== oIndex);
        if (!nextOpts.some((o) => o.correct) && nextOpts.length > 0) {
          nextOpts[0] = { ...nextOpts[0], correct: true };
        }
        return { ...q, options: nextOpts };
      }),
    );
  }

  function setOptionText(qIndex: number, oIndex: number, text: string) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIndex
          ? {
              ...q,
              options: q.options.map((o, idx) => (idx === oIndex ? { ...o, optionText: text } : o)),
            }
          : q,
      ),
    );
  }

  function setCorrectOption(qIndex: number, oIndex: number) {
    setQuestions((prev) =>
      prev.map((q, i) =>
        i === qIndex
          ? {
              ...q,
              options: q.options.map((o, idx) => ({ ...o, correct: idx === oIndex })),
            }
          : q,
      ),
    );
  }

  function validateForm(): string | null {
    if (title.trim().length < 3) return 'Quiz title must be at least 3 characters.';
    if (passingScore < 0 || passingScore > 100) return 'Passing score must be between 0 and 100.';
    if (xpReward < 0 || xpReward > 500) return 'XP reward must be between 0 and 500.';
    if (timeLimitMinutes !== '') {
      const limit = Number(timeLimitMinutes);
      if (!Number.isInteger(limit) || limit < 1 || limit > 240) {
        return 'Time limit must be an integer between 1 and 240 minutes.';
      }
    }
    if (questions.length === 0) return 'Add at least one question.';
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) return `Question ${i + 1}: prompt is required.`;
      if (q.points < 1 || q.points > 100) return `Question ${i + 1}: points must be 1–100.`;
      if (q.questionType === 'FILL_BLANK') {
        if (!q.correctText.trim()) return `Question ${i + 1}: expected answer text is required.`;
      } else {
        if (q.questionType === 'TRUE_FALSE' && q.options.length !== 2) {
          return `Question ${i + 1}: True/False requires exactly 2 options.`;
        }
        if (q.options.length < 2) {
          return `Question ${i + 1}: provide at least 2 options.`;
        }
        if (q.options.some((o) => !o.optionText.trim())) {
          return `Question ${i + 1}: all option texts must be non-empty.`;
        }
        const correctCount = q.options.filter((o) => o.correct).length;
        if (correctCount !== 1) {
          return `Question ${i + 1}: mark exactly 1 correct option.`;
        }
      }
    }
    return null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting || !courseId) return;

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setSuccessMsg(null);
    try {
      await apiRequest<QuizSummaryDto>(
        `/instructor/courses/${courseId}/quizzes`,
        {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            instructions: instructions.trim() || null,
            passingScore: Number(passingScore),
            timeLimitMinutes: timeLimitMinutes === '' ? null : Number(timeLimitMinutes),
            xpReward: Number(xpReward),
            published,
            questions: questions.map((q, qIdx) => ({
              questionType: q.questionType,
              prompt: q.prompt.trim(),
              explanation: q.explanation.trim() || null,
              correctText: q.questionType === 'FILL_BLANK' ? q.correctText.trim() : null,
              points: Number(q.points),
              sortOrder: qIdx + 1,
              options:
                q.questionType === 'FILL_BLANK'
                  ? []
                  : q.options.map((o, oIdx) => ({
                      optionText: o.optionText.trim(),
                      correct: o.correct,
                      sortOrder: oIdx + 1,
                    })),
            })),
          }),
        },
        accessToken,
      );
      setTitle('');
      setInstructions('');
      setPassingScore(70);
      setTimeLimitMinutes('');
      setXpReward(50);
      setPublished(true);
      setQuestions([makeDefaultQuestion('MULTIPLE_CHOICE')]);
      setShowBuilder(false);
      setSuccessMsg('Quiz created successfully.');
      await loadQuizzes();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create quiz.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard/instructor"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Instructor Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Course Quizzes
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            View existing quizzes or build a new server-graded assessment (MCQ, True/False, Fill-in-the-Blank).
          </p>
        </div>
        <Button size="sm" onClick={() => setShowBuilder((prev) => !prev)}>
          <Plus className="h-4 w-4" />
          {showBuilder ? 'Close Builder' : 'New Quiz'}
        </Button>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {showBuilder && (
        <Card className="mt-8 p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Create a New Quiz</h2>
          <form onSubmit={handleSubmit} className="mt-5 space-y-6">
            {formError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Quiz Title</label>
                <input
                  required
                  minLength={3}
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Module 1 Checkpoint Quiz"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Instructions (optional)</label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Briefly describe what this quiz covers..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Pass Score (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={passingScore}
                    onChange={(e) => setPassingScore(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Time Limit (min)</label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    placeholder="None"
                    value={timeLimitMinutes}
                    onChange={(e) => setTimeLimitMinutes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">XP Reward</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={xpReward}
                    onChange={(e) => setXpReward(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                Publish immediately for enrolled students
              </label>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Questions ({questions.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuestions((p) => [...p, makeDefaultQuestion('MULTIPLE_CHOICE')])}
                  >
                    + Multiple Choice
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuestions((p) => [...p, makeDefaultQuestion('TRUE_FALSE')])}
                  >
                    + True/False
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuestions((p) => [...p, makeDefaultQuestion('FILL_BLANK')])}
                  >
                    + Fill-in-Blank
                  </Button>
                </div>
              </div>

              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Question {qIdx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={q.questionType}
                        onChange={(e) => changeQuestionType(qIdx, e.target.value as QuestionType)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                        <option value="TRUE_FALSE">True / False</option>
                        <option value="FILL_BLANK">Fill in the Blank</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.points}
                        onChange={(e) => updateQuestion(qIdx, { points: Number(e.target.value) })}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                        title="Points"
                      />
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          title="Remove question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-3">
                    <input
                      required
                      value={q.prompt}
                      onChange={(e) => updateQuestion(qIdx, { prompt: e.target.value })}
                      placeholder="Enter question prompt..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />

                    {q.questionType === 'FILL_BLANK' ? (
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Correct Answer (case-insensitive match)
                        </label>
                        <input
                          required
                          value={q.correctText}
                          onChange={(e) => updateQuestion(qIdx, { correctText: e.target.value })}
                          placeholder="Expected answer..."
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Options (select the single correct answer)
                        </p>
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={opt.correct}
                              onChange={() => setCorrectOption(qIdx, oIdx)}
                              className="h-4 w-4 text-accent-600"
                            />
                            <input
                              required
                              value={opt.optionText}
                              disabled={q.questionType === 'TRUE_FALSE'}
                              onChange={(e) => setOptionText(qIdx, oIdx, e.target.value)}
                              placeholder={`Option ${oIdx + 1}`}
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-75 dark:border-slate-700 dark:bg-slate-800"
                            />
                            {q.questionType === 'MULTIPLE_CHOICE' && q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeOption(qIdx, oIdx)}
                                className="rounded p-1 text-slate-400 hover:text-rose-500"
                                title="Remove option"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                        {q.questionType === 'MULTIPLE_CHOICE' && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => addOption(qIdx)}>
                            + Add Option
                          </Button>
                        )}
                      </div>
                    )}

                    <input
                      value={q.explanation}
                      onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                      placeholder="Explanation shown after submission (optional)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Creating Quiz...' : 'Create Quiz'}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowBuilder(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Existing Quizzes</h2>
            <ClipboardCheck className="h-4 w-4 text-brand-500" />
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
            </div>
          ) : quizzes.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No quizzes yet for this course. Click &ldquo;New Quiz&rdquo; to create one.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {quizzes.map((quiz) => (
                <li key={quiz.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">{quiz.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {quiz.questionCount} questions &middot; Pass {quiz.passingScore}% &middot; +{quiz.xpReward} XP
                    </p>
                    <div className="mt-1.5">
                      <Badge variant={quiz.published ? 'accent' : 'gold'}>
                        {quiz.published ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => viewQuiz(quiz.id)}>
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6 lg:col-span-7">
          {loadingDetail ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-6 w-6 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
            </div>
          ) : selectedQuiz ? (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Badge variant={selectedQuiz.published ? 'accent' : 'gold'}>
                    {selectedQuiz.published ? 'Published' : 'Draft'}
                  </Badge>
                  <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    {selectedQuiz.title}
                  </h2>
                  {selectedQuiz.instructions && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {selectedQuiz.instructions}
                    </p>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Pass: {selectedQuiz.passingScore}% &middot; +{selectedQuiz.xpReward} XP
                  {selectedQuiz.timeLimitMinutes ? ` · ${selectedQuiz.timeLimitMinutes} min` : ''}
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {selectedQuiz.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{q.questionType}</Badge>
                      <span className="text-xs text-slate-500">{q.points} pt{q.points > 1 ? 's' : ''}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {idx + 1}. {q.prompt}
                    </p>
                    {q.questionType === 'FILL_BLANK' ? (
                      <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
                        Answer: <span className="font-semibold">{q.correctText}</span>
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1">
                        {q.options.map((opt) => (
                          <li
                            key={opt.id}
                            className={`flex items-center gap-2 text-xs ${
                              opt.correct
                                ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {opt.correct ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 inline-block" />}
                            <span>{opt.optionText}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {q.explanation && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                        Explanation: {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-[240px] items-center justify-center text-center text-sm text-slate-500 dark:text-slate-400">
              Select a quiz on the left to inspect its questions and answer key.
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
