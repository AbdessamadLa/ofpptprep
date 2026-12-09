import { AnswerOptionId, Question, PreparedQuestion, Theme } from '../models';

export interface ValidationIssue { questionId?: string; message: string; }
export interface ValidationReport { valid: boolean; issues: ValidationIssue[]; validCount: number; totalCount: number; }

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function prepareQuestion(q: Question, rng: () => number = Math.random): PreparedQuestion {
  // For single/multiple/affirmations we can shuffle options. For truefalse/association keep order to avoid confusion.
  const shouldShuffle = q.type === 'single' || q.type === 'multiple' || q.type === 'affirmations';
  const optionOrder = shouldShuffle ? shuffle(q.options.map((o) => o.id), rng) : q.options.map((o) => o.id);
  return { ...q, options: q.options.map((o) => ({ ...o })), optionOrder, correctAnswers: q.correctAnswers.slice(), themeIds: q.themeIds.slice() };
}

export function isQuestionUsable(q: Question, themeIds: Set<string>): boolean {
  if (q.status !== 'validated') return false;
  if (!q.id || !q.question) return false;
  if (!q.themeIds.length || q.themeIds.some((t) => !themeIds.has(t))) return false;
  if (!q.options || q.options.length < 2) return false;
  if (!q.correctAnswers || q.correctAnswers.length === 0) return false;
  const optionIds = new Set(q.options.map((o) => o.id));
  if (q.correctAnswers.some((a) => !optionIds.has(a))) return false;
  if (!q.explanation) return false;
  return true;
}

export function validateQuestionBank(questions: unknown, themes: Theme[]): ValidationReport {
  const issues: ValidationIssue[] = [];
  if (!Array.isArray(questions)) return { valid: false, issues: [{ message: 'Le fichier de questions doit contenir un tableau.' }], validCount: 0, totalCount: 0 };
  const themeIds = new Set(themes.map((t) => t.id));
  const seen = new Set<string>();
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as Record<string, unknown>;
    const id = typeof q['id'] === 'string' ? (q['id'] as string) : `index ${i}`;
    if (seen.has(id)) issues.push({ questionId: id, message: 'ID en double.' }); else seen.add(id);
    if (typeof q['question'] !== 'string' || !(q['question'] as string).trim()) issues.push({ questionId: id, message: 'Question manquante.' });
    const tids = q['themeIds'];
    if (!Array.isArray(tids) || tids.length === 0) issues.push({ questionId: id, message: 'themeIds manquant.' });
    else for (const t of tids) if (typeof t !== 'string' || !themeIds.has(t)) issues.push({ questionId: id, message: `Thème invalide: ${String(t)}` });
    const opts = q['options'];
    if (!Array.isArray(opts) || opts.length < 2) issues.push({ questionId: id, message: 'Options insuffisantes.' });
    const correct = q['correctAnswers'] ?? q['correctAnswer'] ?? q['correctOptionId'];
    const corrArr = Array.isArray(correct) ? correct : (typeof correct === 'string' ? [correct] : []);
    if (corrArr.length === 0) issues.push({ questionId: id, message: 'Réponse correcte manquante.' });
    if (typeof q['explanation'] !== 'string' || !(q['explanation'] as string).trim()) issues.push({ questionId: id, message: 'Explication manquante.' });
  }
  const bad = new Set(issues.map((i) => i.questionId));
  const validCount = questions.filter((q) => typeof (q as any)?.id === 'string' && !bad.has((q as any).id)).length;
  return { valid: issues.length === 0, issues, validCount, totalCount: questions.length };
}

export function sameAnswerSet(a: AnswerOptionId[], b: AnswerOptionId[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort().join('|');
  const sb = [...b].sort().join('|');
  return sa === sb;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
