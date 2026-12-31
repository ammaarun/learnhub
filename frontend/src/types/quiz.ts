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

export interface InstructorQuizSummaryDto {
  id: string;
  courseId: string;
  moduleId: string | null;
  title: string;
  instructions: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  xpReward: number;
  published: boolean;
  questionCount: number;
  createdAt: string;
}

export interface InstructorOptionDto {
  id: string;
  optionText: string;
  correct: boolean;
  sortOrder: number;
}

export interface InstructorQuestionDto {
  id: string;
  questionType: QuestionType;
  prompt: string;
  explanation: string | null;
  correctText: string | null;
  points: number;
  sortOrder: number;
  options: InstructorOptionDto[];
}

export interface InstructorQuizDetailDto {
  id: string;
  courseId: string;
  courseTitle: string;
  moduleId: string | null;
  title: string;
  instructions: string | null;
  passingScore: number;
  timeLimitMinutes: number | null;
  xpReward: number;
  published: boolean;
  createdAt: string;
  questions: InstructorQuestionDto[];
}
