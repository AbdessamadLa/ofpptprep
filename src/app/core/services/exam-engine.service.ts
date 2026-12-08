import { Injectable } from '@angular/core';
import {
  ExamAttempt,
  ExamConfig,
  PreparedQuestion,
  Question,
  Theme,
  AnswerOption
} from '../models';
import { prepareQuestion, shuffle, uid } from './question-utils';

/**
 * Configurable theme weights. Keys are theme IDs, values are relative weights.
 * Equal weights by default. Adjust here to favor some themes without changing the engine.
 */
export const DEFAULT_THEME_WEIGHTS: Record<string, number> = {
  'theme-1': 1,
  'theme-2': 1,
  'theme-3': 1,
  'theme-4': 1,
  'theme-5': 1,
  'theme-6': 1,
  'theme-7': 1,
  'theme-8': 1,
  'theme-9': 1,
  'theme-10': 1,
  'theme-11': 1,
  'theme-12': 1
};

export interface ExamGenerationOptions {
  questionCount: number;
  durationMinutes: number;
  themeWeights?: Record<string, number>;
  /** IDs of questions used in recent exams to deprioritize. */
  recentQuestionIds?: Set<string>;
  /** Max share for a single theme (soft cap) to avoid excessive concentration. */
  maxThemeShare?: number;
}

export interface ExamGenerationResult {
  attempt: ExamAttempt | null;
  error?: string;
  warning?: string;
}

function pickWeighted<T>(items: T[], weightFn: (item: T) => number, rng: () => number): T | null {
  const total = items.reduce((s, it) => s + Math.max(0, weightFn(it)), 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const it of items) {
    r -= Math.max(0, weightFn(it));
    if (r <= 0) return it;
  }
  return items[items.length - 1] ?? null;
}

@Injectable({ providedIn: 'root' })
export class ExamEngineService {
  /**
   * Selects questions for an exam. Does not repeat questions.
   * Returns an error if there are not enough eligible questions.
   */
  generateExam(
    eligible: Question[],
    themes: Theme[],
    options: ExamGenerationOptions
  ): ExamGenerationResult {
    const count = options.questionCount;
    if (eligible.length < count) {
      return {
        attempt: null,
        error:
          `La banque de questions validées contient ${eligible.length} question(s) éligible(s), ` +
          `mais l'examen en demande ${count}. Ajoutez davantage de questions validées avant de lancer un examen.`
      };
    }

    const rng = Math.random;
    const weights = { ...DEFAULT_THEME_WEIGHTS, ...(options.themeWeights ?? {}) };
    const recent = options.recentQuestionIds ?? new Set<string>();
    const maxThemeShare = options.maxThemeShare ?? 0.35; // soft cap

    // Prefer questions not seen recently.
    const fresh = eligible.filter((q) => !recent.has(q.id));
    const stale = eligible.filter((q) => recent.has(q.id));
    // If we have enough fresh questions, use only fresh; otherwise supplement with stale.
    const pool = fresh.length >= count ? fresh : [...fresh, ...shuffle(stale, rng)];

    const selected = this.selectBalanced(pool, themes, count, weights, maxThemeShare, rng);

    if (selected.length < count) {
      // Fallback: fill from remaining eligible not yet selected (should be rare).
      const selectedIds = new Set(selected.map((q) => q.id));
      const remaining = shuffle(eligible.filter((q) => !selectedIds.has(q.id)), rng);
      for (const q of remaining) {
        if (selected.length >= count) break;
        selected.push(q);
      }
    }

    if (selected.length < count) {
      return {
        attempt: null,
        error:
          `Impossible de constituer un examen de ${count} questions uniques avec la banque actuelle (${eligible.length} disponibles).`
      };
    }

    // Randomize question order.
    const ordered = shuffle(selected, rng);
    // Randomize answer order per question while preserving correct answer mapping.
    const prepared: PreparedQuestion[] = ordered.map((q) => prepareQuestion(q, rng));

    const now = new Date();
    const durationMinutes = Math.max(5, Math.round(options.durationMinutes));
    const deadline = new Date(now.getTime() + durationMinutes * 60 * 1000);

    const attempt: ExamAttempt = {
      id: uid('exam'),
      createdAt: now.toISOString(),
      startedAt: now.toISOString(),
      deadlineAt: deadline.toISOString(),
      submittedAt: null,
      durationMinutes,
      questions: prepared,
      answers: {},
      status: 'in-progress',
      result: null
    };

    // Initialize empty answers.
    for (const q of prepared) {
      attempt.answers[q.id] = { questionId: q.id, selected: null, markedForReview: false };
    }

    let warning: string | undefined;
    if (fresh.length < count && fresh.length > 0) {
      warning = `La banque contient peu de questions non vues récemment : certaines questions ont pu déjà apparaître dans des examens précédents.`;
    }

    return { attempt, warning };
  }

  private selectBalanced(
    pool: Question[],
    themes: Theme[],
    count: number,
    weights: Record<string, number>,
    maxThemeShare: number,
    rng: () => number
  ): Question[] {
    const selected: Question[] = [];
    const selectedIds = new Set<string>();
    const themeCounts: Record<string, number> = {};
    for (const t of themes) themeCounts[t.id] = 0;

    const maxPerTheme = Math.max(1, Math.floor(count * maxThemeShare));

    // Build candidate buckets per theme (a question can appear in multiple buckets).
    const byTheme: Record<string, Question[]> = {};
    for (const t of themes) byTheme[t.id] = [];
    for (const q of pool) {
      for (const tid of q.themeIds) {
        if (byTheme[tid]) byTheme[tid].push(q);
      }
    }
    // Shuffle buckets for randomness.
    for (const tid of Object.keys(byTheme)) byTheme[tid] = shuffle(byTheme[tid], rng);

    const difficultyTarget = this.buildDifficultyTargets(pool, count);

    // First pass: try to pick respecting soft theme cap and difficulty mix.
    const themeIds = themes.map((t) => t.id);
    let guard = 0;
    while (selected.length < count && guard < count * 20) {
      guard++;
      // Pick a theme weighted by configured weight, but penalize themes already at cap or overrepresented.
      const themeId = pickWeighted(themeIds, (tid) => {
        const w = weights[tid] ?? 1;
        const c = themeCounts[tid] ?? 0;
        if (c >= maxPerTheme) return 0.05 * w; // soft cap, not hard
        const remaining = (byTheme[tid] ?? []).filter((q) => !selectedIds.has(q.id)).length;
        if (remaining === 0) return 0;
        // favor themes that are underrepresented relative to weight
        const targetShare = w / Math.max(1, themeIds.reduce((s, x) => s + (weights[x] ?? 1), 0));
        const currentShare = c / Math.max(1, selected.length);
        const balanceFactor = currentShare < targetShare ? 1.5 : currentShare > targetShare * 1.5 ? 0.5 : 1;
        return w * balanceFactor;
      }, rng);

      if (!themeId) break;
      const bucket = (byTheme[themeId] ?? []).filter((q) => !selectedIds.has(q.id));
      if (bucket.length === 0) {
        // No more for this theme; try any remaining.
        const any = pool.find((q) => !selectedIds.has(q.id));
        if (!any) break;
        this.addSelected(any, selected, selectedIds, themeCounts);
        continue;
      }

      // Prefer a question that also helps satisfy difficulty mix.
      const picked = this.pickByDifficultyNeed(bucket, selected, count, difficultyTarget, rng) ?? bucket[0];
      this.addSelected(picked, selected, selectedIds, themeCounts);
    }

    // Second pass: fill any remaining slots ignoring caps.
    if (selected.length < count) {
      const remaining = shuffle(pool.filter((q) => !selectedIds.has(q.id)), rng);
      for (const q of remaining) {
        if (selected.length >= count) break;
        this.addSelected(q, selected, selectedIds, themeCounts);
      }
    }

    return selected;
  }

  private addSelected(
    q: Question,
    selected: Question[],
    selectedIds: Set<string>,
    themeCounts: Record<string, number>
  ): void {
    if (selectedIds.has(q.id)) return;
    selected.push(q);
    selectedIds.add(q.id);
    for (const tid of q.themeIds) {
      themeCounts[tid] = (themeCounts[tid] ?? 0) + 1;
    }
  }

  private buildDifficultyTargets(pool: Question[], count: number): Record<string, number> {
    // Aim for a proportional mix based on what's available, with a minimum presence when possible.
    const available = { easy: 0, medium: 0, hard: 0 } as Record<string, number>;
    for (const q of pool) {
      if (available[q.difficulty] !== undefined) available[q.difficulty]++;
    }
    const totalAvail = available['easy'] + available['medium'] + available['hard'] || 1;
    const targets: Record<string, number> = {};
    for (const d of ['easy', 'medium', 'hard']) {
      const proportion = available[d] / totalAvail;
      // Ensure at least 1 if available and count is large enough, otherwise proportional.
      let t = Math.round(proportion * count);
      if (available[d] > 0 && count >= 10 && t < 1) t = 1;
      targets[d] = t;
    }
    return targets;
  }

  private pickByDifficultyNeed(
    bucket: Question[],
    selected: Question[],
    count: number,
    targets: Record<string, number>,
    rng: () => number
  ): Question | null {
    if (bucket.length === 0) return null;
    const current: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
    for (const q of selected) current[q.difficulty] = (current[q.difficulty] ?? 0) + 1;

    // Score each candidate by how much it helps fill a deficit.
    const scored = bucket.map((q) => {
      const deficit = (targets[q.difficulty] ?? 0) - (current[q.difficulty] ?? 0);
      // small random jitter to avoid deterministic picks
      const score = deficit + rng() * 0.3;
      return { q, score };
    });
    scored.sort((a, b) => b.score - a.score);
    // Pick among top few to keep randomness.
    const top = scored.slice(0, Math.min(5, scored.length));
    return top[Math.floor(rng() * top.length)]?.q ?? bucket[0];
  }

  getRecentQuestionIds(history: ExamAttempt[], lastN = 3): Set<string> {
    const ids = new Set<string>();
    const recent = history
      .slice()
      .sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt))
      .slice(0, lastN);
    for (const attempt of recent) {
      for (const q of attempt.questions ?? []) ids.add(q.id);
    }
    return ids;
  }
}
