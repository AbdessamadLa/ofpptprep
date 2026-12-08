export interface Theme {
  id: string;
  number: number;
  title: string;
}

export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionType = 'knowledge' | 'understanding' | 'application' | 'analysis' | 'tricky';
export type QuestionStatus = 'draft' | 'validated' | 'rejected';
export type AnswerOption = 'A' | 'B' | 'C' | 'D' | 'E';

export const ANSWER_OPTIONS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
  E: string;
}

export interface Question {
  id: string;
  themeIds: string[];
  difficulty: Difficulty;
  type: QuestionType;
  question: string;
  options: QuestionOptions;
  correctAnswer: AnswerOption;
  explanation: string;
  source: string;
  status: QuestionStatus;
}

/** A question prepared for an exam/practice session with shuffled option order. */
export interface PreparedQuestion {
  id: string;
  themeIds: string[];
  difficulty: Difficulty;
  type: QuestionType;
  question: string;
  /** Option keys in displayed order (e.g. ['C','A','E','B','D']). */
  optionOrder: AnswerOption[];
  options: QuestionOptions;
  correctAnswer: AnswerOption;
  explanation: string;
  source: string;
}

export interface ExamConfig {
  durationMinutes: number;
  questionCount: number;
}

export type ExamQuestionState = 'unanswered' | 'answered' | 'review' | 'answered-review';

export interface ExamAnswer {
  questionId: string;
  selected: AnswerOption | null;
  markedForReview: boolean;
}

export interface ExamAttempt {
  id: string;
  createdAt: string; // ISO
  startedAt: string; // ISO
  deadlineAt: string; // ISO
  submittedAt: string | null;
  durationMinutes: number;
  questions: PreparedQuestion[];
  answers: Record<string, ExamAnswer>; // keyed by questionId
  status: 'in-progress' | 'submitted' | 'expired';
  result: ExamResult | null;
}

export interface QuestionResult {
  questionId: string;
  themeIds: string[];
  difficulty: Difficulty;
  question: string;
  options: QuestionOptions;
  optionOrder: AnswerOption[];
  selected: AnswerOption | null;
  correctAnswer: AnswerOption;
  isCorrect: boolean;
  isUnanswered: boolean;
  score: number; // +1, -1, 0
  explanation: string;
  source: string;
}

export interface ThemePerformance {
  themeId: string;
  themeTitle: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  score: number;
}

export interface ExamResult {
  finalScore: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  correctPercentage: number;
  timeUsedSeconds: number;
  totalSeconds: number;
  byTheme: ThemePerformance[];
  questions: QuestionResult[];
}

export interface PracticeConfig {
  themeId: string | 'all';
  difficulty: Difficulty | 'all';
  type: QuestionType | 'all';
  count: number;
}

export interface PracticeAnswer {
  questionId: string;
  selected: AnswerOption | null;
  revealed: boolean;
}

export interface PracticeSession {
  id: string;
  createdAt: string;
  config: PracticeConfig;
  questions: PreparedQuestion[];
  answers: Record<string, PracticeAnswer>;
  currentIndex: number;
  completed: boolean;
}

export interface AppSettings {
  examDurationMinutes: number;
  darkMode: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  examDurationMinutes: 120,
  darkMode: false
};
