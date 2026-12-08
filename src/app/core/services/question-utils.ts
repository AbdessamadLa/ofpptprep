import {
  AnswerOption,
  ANSWER_OPTIONS,
  Difficulty,
  ExamAttempt,
  ExamResult,
  PracticeSession,
  PreparedQuestion,
  Question,
  QuestionType,
  Theme
} from '../models';

export interface ValidationIssue {
  questionId?: string;
  message: string;
}

export interface ValidationReport {
  valid: boolean;
  issues: ValidationIssue[];
  validCount: number;
  totalCount: number;
}

const OPTION_KEYS: AnswerOption[] = ['A', 'B', 'C', 'D', 'E'];

export function isValidOptionKey(value: unknown): value is AnswerOption {
  return typeof value === 'string' && (OPTION_KEYS as string[]).includes(value);
}

export function validateQuestionBank(questions: unknown, themes: Theme[]): ValidationReport {
  const issues: ValidationIssue[] = [];
  const themeIds = new Set(themes.map((t) => t.id));

  if (!Array.isArray(questions)) {
    return { valid: false, issues: [{ message: 'Le fichier questions.json doit contenir un tableau.' }], validCount: 0, totalCount: 0 };
  }

  const seenIds = new Set<string>();
  const seenTexts = new Set<string>();

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as Record<string, unknown>;
    const rawId = q['id'];
    const id = typeof rawId === 'string' ? rawId : undefined;
    const label = id ?? `index ${i}`;

    if (!id || !id.trim()) {
      issues.push({ questionId: label, message: 'Identifiant (id) manquant ou vide.' });
    } else if (seenIds.has(id)) {
      issues.push({ questionId: id, message: 'Identifiant (id) en double.' });
    } else {
      seenIds.add(id);
    }

    const rawQuestion = q['question'];
    const text = typeof rawQuestion === 'string' ? rawQuestion.trim() : '';
    if (!text) {
      issues.push({ questionId: label, message: 'Texte de la question manquant.' });
    } else {
      const norm = normalizeText(text);
      if (seenTexts.has(norm)) {
        issues.push({ questionId: label, message: 'Texte de question potentiellement en double.' });
      }
      seenTexts.add(norm);
    }

    const rawThemeIds = q['themeIds'];
    if (!Array.isArray(rawThemeIds) || rawThemeIds.length === 0) {
      issues.push({ questionId: label, message: 'themeIds manquant ou vide.' });
    } else {
      for (const tid of rawThemeIds as unknown[]) {
        if (typeof tid !== 'string' || !themeIds.has(tid)) {
          issues.push({ questionId: label, message: `Référence de thème invalide: ${String(tid)}.` });
        }
      }
    }

    const allowedDiff = ['easy', 'medium', 'hard'];
    if (!allowedDiff.includes(String(q['difficulty']))) {
      issues.push({ questionId: label, message: 'Difficulté invalide (easy, medium, hard).' });
    }

    const allowedType = ['knowledge', 'understanding', 'application', 'analysis', 'tricky'];
    if (!allowedType.includes(String(q['type']))) {
      issues.push({ questionId: label, message: 'Type invalide.' });
    }

    const opts = q['options'] as Record<string, unknown> | undefined;
    if (!opts || typeof opts !== 'object' || Array.isArray(opts)) {
      issues.push({ questionId: label, message: 'Options manquantes ou invalides.' });
    } else {
      const keys = Object.keys(opts).sort();
      const expected = ['A', 'B', 'C', 'D', 'E'];
      if (keys.length !== 5 || keys.some((k, idx) => k !== expected[idx])) {
        issues.push({ questionId: label, message: 'Les options doivent être exactement A, B, C, D, E.' });
      }
      for (const k of expected) {
        const v = opts[k];
        if (typeof v !== 'string' || !v.trim()) {
          issues.push({ questionId: label, message: `Option ${k} manquante ou vide.` });
        }
      }
    }

    if (!isValidOptionKey(q['correctAnswer'])) {
      issues.push({ questionId: label, message: 'correctAnswer invalide (doit être A, B, C, D ou E).' });
    }

    const rawExplanation = q['explanation'];
    if (typeof rawExplanation !== 'string' || !rawExplanation.trim()) {
      issues.push({ questionId: label, message: 'Explication manquante.' });
    }

    const rawSource = q['source'];
    if (typeof rawSource !== 'string' || !rawSource.trim()) {
      issues.push({ questionId: label, message: 'Source manquante.' });
    }

    const allowedStatus = ['draft', 'validated', 'rejected'];
    if (!allowedStatus.includes(String(q['status']))) {
      issues.push({ questionId: label, message: 'Statut invalide (draft, validated, rejected).' });
    }
  }

  const badIds = new Set(issues.map((i) => i.questionId));
  const validCount = (questions as unknown[]).filter((q) => {
    const id = (q as Record<string, unknown>)['id'];
    return typeof id === 'string' && !badIds.has(id);
  }).length;

  return { valid: issues.length === 0, issues, validCount, totalCount: questions.length };
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isQuestionUsable(q: Question, themeIds: Set<string>): boolean {
  if (q.status !== 'validated') return false;
  if (!q.id || !q.question) return false;
  if (!Array.isArray(q.themeIds) || q.themeIds.length === 0) return false;
  if (q.themeIds.some((t) => !themeIds.has(t))) return false;
  const keys = Object.keys(q.options || {}).sort().join(',');
  if (keys !== 'A,B,C,D,E') return false;
  if (!isValidOptionKey(q.correctAnswer)) return false;
  if (!q.explanation || !q.source) return false;
  return true;
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function shuffleOptions(
  options: Question['options'],
  correctAnswer: AnswerOption,
  rng: () => number = Math.random
): { optionOrder: AnswerOption[]; options: Question['options']; correctAnswer: AnswerOption } {
  // Randomize which text appears under which letter (A-E remain in display order).
  // This preserves the correct answer mapping by updating correctAnswer to the new letter.
  const keys = ANSWER_OPTIONS.slice();
  const shuffledSources = shuffle(keys.slice(), rng);
  const newOptions = {} as Question['options'];
  let newCorrect: AnswerOption = correctAnswer;
  for (let i = 0; i < keys.length; i++) {
    const targetKey = keys[i];
    const sourceKey = shuffledSources[i];
    newOptions[targetKey] = options[sourceKey];
    if (sourceKey === correctAnswer) {
      newCorrect = targetKey;
    }
  }
  return { optionOrder: keys.slice(), options: newOptions, correctAnswer: newCorrect };
}

export function prepareQuestion(q: Question, rng: () => number = Math.random): PreparedQuestion {
  const shuffled = shuffleOptions(q.options, q.correctAnswer, rng);
  return {
    id: q.id,
    themeIds: q.themeIds.slice(),
    difficulty: q.difficulty,
    type: q.type,
    question: q.question,
    optionOrder: shuffled.optionOrder,
    options: shuffled.options,
    correctAnswer: shuffled.correctAnswer,
    explanation: q.explanation,
    source: q.source
  };
}

export function uid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`;
}
