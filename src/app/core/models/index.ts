export interface Theme {
  id: string;
  number: number;
  title: string;
}

export type Difficulty = 'expert' | 'hard' | 'medium' | 'easy';
export type QuestionType = 'single' | 'multiple' | 'truefalse' | 'association' | 'affirmations';
export type QuestionStatus = 'draft' | 'validated' | 'rejected';
export type AnswerOptionId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface QuestionOption {
  id: AnswerOptionId;
  text: string;
}

export interface Affirmation {
  label: string; // I, II, III, IV...
  text: string;
}

export interface Question {
  id: string;
  themeIds: string[];
  difficulty: Difficulty;
  type: QuestionType;
  question: string;
  affirmations?: Affirmation[];
  options: QuestionOption[];
  correctAnswers: AnswerOptionId[]; // one or more
  optionExplanations?: Record<string, string>; // explain each proposition
  explanation: string; // global explanation
  trap?: string; // piège / nuance
  source: string;
  status: QuestionStatus;
}

export interface PreparedQuestion extends Question {
  optionOrder: AnswerOptionId[]; // display order
}

export interface QuizAnswer {
  questionId: string;
  selected: AnswerOptionId[]; // supports multiple
}

export interface QuestionResult {
  questionId: string;
  question: string;
  affirmations?: Affirmation[];
  options: QuestionOption[];
  optionOrder: AnswerOptionId[];
  selected: AnswerOptionId[];
  correctAnswers: AnswerOptionId[];
  isCorrect: boolean;
  optionExplanations?: Record<string, string>;
  explanation: string;
  trap?: string;
  source: string;
  themeIds: string[];
  type: QuestionType;
}

export interface ThemeGap {
  themeId: string;
  themeTitle: string;
  total: number;
  correct: number;
  percent: number;
}

export interface QuizResult {
  scoreOn12: number;
  scoreOn20: number;
  percentage: number;
  total: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  byTheme: ThemeGap[];
  gaps: string[]; // notions to revise (based on missed themes/questions)
  questions: QuestionResult[];
}

export interface QuizAttempt {
  id: string;
  createdAt: string;
  submittedAt: string | null;
  questions: PreparedQuestion[];
  answers: Record<string, QuizAnswer>;
  status: 'in-progress' | 'submitted';
  result: QuizResult | null;
}

export interface AppSettings {
  darkMode: boolean;
  lastWeakThemeIds: string[]; // for adaptation
}

export const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  lastWeakThemeIds: []
};
