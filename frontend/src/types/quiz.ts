export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_BLANK';

export interface QuizSummaryDto {
  id: string;
  courseId: string;
  moduleId: string | null;
  title: string;
  instructions: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  xpReward: number;
  questionCount: number;
  passedBefore: boolean;
  attemptCount: number;
  hasOpenAttempt: boolean;
}

export interface TakeOptionDto {
  id: string;
  optionText: string;
  sortOrder: number;
}

export interface TakeQuestionDto {
  id: string;
  questionType: QuestionType;
  prompt: string;
  points: number;
  sortOrder: number;
  options: TakeOptionDto[];
}

export interface StartAttemptResponse {
  attemptId: string;
  quizId: string;
  courseId: string;
  title: string;
  instructions: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  xpReward: number;
  startedAt: string;
  questions: TakeQuestionDto[];
}

export interface QuestionResultDto {
  questionId: string;
  questionType: QuestionType;
  prompt: string;
  selectedOptionId: string | null;
  selectedOptionText: string | null;
  textAnswer: string | null;
  correctAnswerDisplay: string;
  correct: boolean;
  explanation: string | null;
}

export interface AttemptResultDto {
  attemptId: string;
  quizId: string;
  courseId: string;
  quizTitle: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  passingScore: number;
  passed: boolean;
  timeTakenSeconds: number;
  xpAwarded: number;
  startedAt: string;
  submittedAt: string;
  answers: QuestionResultDto[];
}

export interface AttemptHistoryItemDto {
  attemptId: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  passed: boolean;
  timeTakenSeconds: number;
  xpAwarded: number;
  startedAt: string;
  submittedAt: string;
}
