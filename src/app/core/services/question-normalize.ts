import { AnswerOptionId, Question, QuestionOption, QuestionStatus, QuestionType, Theme, Difficulty, Affirmation } from '../models';

function asString(v: unknown): string { return typeof v === 'string' ? v : ''; }

export function normalizeTheme(raw: unknown, index: number): Theme | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r['id']).trim();
  const title = asString(r['title']).trim() || asString(r['name']).trim();
  const number = typeof r['number'] === 'number' ? r['number'] : index + 1;
  if (!id || !title) return null;
  return { id, number, title };
}

const VALID_OPTION_IDS: AnswerOptionId[] = ['A','B','C','D','E','F'];

function normalizeOptions(raw: unknown): QuestionOption[] {
  if (Array.isArray(raw)) {
    return raw.map((o) => {
      if (!o || typeof o !== 'object') return null;
      const r = o as Record<string, unknown>;
      const id = asString(r['id']).trim().toUpperCase() as AnswerOptionId;
      const text = asString(r['text']).trim();
      if (!VALID_OPTION_IDS.includes(id) || !text) return null;
      return { id, text };
    }).filter((o): o is QuestionOption => o !== null);
  }
  if (raw && typeof raw === 'object') {
    // old map format {A:"..."}
    const r = raw as Record<string, unknown>;
    return (['A','B','C','D','E','F'] as AnswerOptionId[])
      .filter((k) => typeof r[k] === 'string' && (r[k] as string).trim())
      .map((k) => ({ id: k, text: (r[k] as string).trim() }));
  }
  return [];
}

function normalizeAffirmations(raw: unknown): Affirmation[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items = raw.map((a) => {
    if (!a || typeof a !== 'object') return null;
    const r = a as Record<string, unknown>;
    const label = asString(r['label']).trim();
    const text = asString(r['text']).trim();
    if (!label || !text) return null;
    return { label, text };
  }).filter((a): a is Affirmation => a !== null);
  return items.length ? items : undefined;
}

function normalizeCorrectAnswers(r: Record<string, unknown>): AnswerOptionId[] {
  const raw = r['correctAnswers'] ?? r['correctAnswer'] ?? r['correctOptionId'];
  if (Array.isArray(raw)) {
    return raw.map((x) => asString(x).trim().toUpperCase()).filter((x): x is AnswerOptionId => VALID_OPTION_IDS.includes(x as AnswerOptionId));
  }
  if (typeof raw === 'string') {
    const v = raw.trim().toUpperCase();
    if (VALID_OPTION_IDS.includes(v as AnswerOptionId)) return [v as AnswerOptionId];
  }
  return [];
}

function normalizeType(raw: unknown): QuestionType {
  const v = asString(raw).toLowerCase();
  if (v === 'single' || v === 'multiple' || v === 'truefalse' || v === 'association' || v === 'affirmations') return v;
  // map old types
  if (v === 'knowledge' || v === 'understanding' || v === 'theory' || v === 'recall' || v === 'comprehension') return 'single';
  if (v === 'application' || v === 'analysis' || v === 'tricky' || v === 'case' || v === 'scenario') return 'single';
  return 'single';
}

function normalizeSource(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    return [asString(r['document']).trim(), asString(r['reference']).trim()].filter(Boolean).join(' — ');
  }
  return '';
}

function normalizeOptionExplanations(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' && v.trim()) out[k.toUpperCase()] = v.trim();
  }
  return Object.keys(out).length ? out : undefined;
}

export function normalizeQuestion(raw: unknown): Question | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = asString(r['id']).trim();
  const question = asString(r['question']).trim();
  if (!id || !question) return null;

  const themeIds = Array.isArray(r['themeIds']) ? r['themeIds'].filter((x): x is string => typeof x === 'string') : [];
  const difficulty = (['expert','hard','medium','easy'] as string[]).includes(asString(r['difficulty'])) ? (asString(r['difficulty']) as Difficulty) : 'expert';
  const type = normalizeType(r['type'] ?? r['questionType']);
  const options = normalizeOptions(r['options']);
  if (options.length < 2) return null;
  const correctAnswers = normalizeCorrectAnswers(r);
  if (correctAnswers.length === 0) return null;

  const statusRaw = asString(r['status']) || asString(r['validationStatus']);
  const status: QuestionStatus = statusRaw === 'validated' ? 'validated' : statusRaw === 'rejected' ? 'rejected' : 'draft';

  return {
    id,
    themeIds,
    difficulty,
    type,
    question,
    affirmations: normalizeAffirmations(r['affirmations']),
    options,
    correctAnswers,
    optionExplanations: normalizeOptionExplanations(r['optionExplanations']),
    explanation: asString(r['explanation']).trim(),
    trap: asString(r['trap']).trim() || undefined,
    source: normalizeSource(r['source']),
    status
  };
}

export function extractQuestionsPayload(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const r = raw as Record<string, unknown>;
    if (Array.isArray(r['questions'])) return r['questions'] as unknown[];
  }
  return [];
}
