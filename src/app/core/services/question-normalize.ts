import { AnswerOption, Question, QuestionOptions, QuestionStatus, Difficulty, QuestionType, Theme } from '../models';

function asString(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

export function normalizeTheme(raw: unknown, index: number): Theme | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r['id']).trim();
  const title = asString(r['title']).trim() || asString(r['name']).trim();
  const number = typeof r['number'] === 'number' ? r['number'] : index + 1;
  if (!id || !title) return null;
  return { id, number, title };
}

export function normalizeQuestion(raw: unknown): Question | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const id = asString(r['id']).trim();
  const question = asString(r['question']).trim();
  if (!id || !question) return null;

  const themeIds = Array.isArray(r['themeIds']) ? r['themeIds'].filter((x): x is string => typeof x === 'string') : [];

  const difficultyRaw = asString(r['difficulty']);
  const difficulty: Difficulty = (['easy', 'medium', 'hard'] as string[]).includes(difficultyRaw)
    ? (difficultyRaw as Difficulty)
    : 'medium';

  const typeRaw = asString(r['type']) || asString(r['questionType']);
  const typeMap: Record<string, QuestionType> = {
    knowledge: 'knowledge',
    understanding: 'understanding',
    application: 'application',
    analysis: 'analysis',
    tricky: 'tricky',
    // aliases from real bank
    theory: 'knowledge',
    recall: 'knowledge',
    comprehension: 'understanding',
    case: 'application',
    scenario: 'application'
  };
  const type: QuestionType = typeMap[typeRaw] ?? 'knowledge';

  // options: map {A:..} or array [{id,text}]
  let options: QuestionOptions | null = null;
  const rawOptions = r['options'];
  if (Array.isArray(rawOptions)) {
    const map: Partial<QuestionOptions> = {};
    for (const o of rawOptions) {
      if (o && typeof o === 'object') {
        const or = o as Record<string, unknown>;
        const k = asString(or['id']).trim().toUpperCase();
        const v = asString(or['text']);
        if (k === 'A' || k === 'B' || k === 'C' || k === 'D' || k === 'E') map[k] = v;
      }
    }
    if (map.A && map.B && map.C && map.D && map.E) {
      options = { A: map.A, B: map.B, C: map.C, D: map.D, E: map.E };
    }
  } else if (rawOptions && typeof rawOptions === 'object' && !Array.isArray(rawOptions)) {
    const o = rawOptions as Record<string, unknown>;
    const A = asString(o['A']);
    const B = asString(o['B']);
    const C = asString(o['C']);
    const D = asString(o['D']);
    const E = asString(o['E']);
    if (A && B && C && D && E) options = { A, B, C, D, E };
  }
  if (!options) return null;

  const correctRaw = (asString(r['correctAnswer']) || asString(r['correctOptionId'])).trim().toUpperCase();
  const correctAnswer = (['A', 'B', 'C', 'D', 'E'] as string[]).includes(correctRaw)
    ? (correctRaw as AnswerOption)
    : null;
  if (!correctAnswer) return null;

  const explanation = asString(r['explanation']).trim();

  // source: string or {document, reference}
  let source = '';
  const rawSource = r['source'];
  if (typeof rawSource === 'string') {
    source = rawSource.trim();
  } else if (rawSource && typeof rawSource === 'object') {
    const sr = rawSource as Record<string, unknown>;
    const doc = asString(sr['document']).trim();
    const ref = asString(sr['reference']).trim();
    source = [doc, ref].filter(Boolean).join(' — ');
  }

  const statusRaw = asString(r['status']) || asString(r['validationStatus']);
  const status: QuestionStatus = statusRaw === 'validated' ? 'validated' : statusRaw === 'rejected' ? 'rejected' : 'draft';

  return { id, themeIds, difficulty, type, question, options, correctAnswer, explanation, source, status };
}

export function extractQuestionsPayload(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    if (Array.isArray(r['questions'])) return r['questions'] as unknown[];
  }
  return [];
}
