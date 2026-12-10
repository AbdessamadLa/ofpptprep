import { Injectable, signal, computed } from '@angular/core';
import { QuizAttempt, QuizAnswer, QuizResult, QuestionResult, ThemeGap, PreparedQuestion, AnswerOptionId, Theme } from '../models';
import { prepareQuestion, shuffle, sameAnswerSet, uid } from './question-utils';
import { StorageService } from './storage.service';
import { QuestionBankService } from './question-bank.service';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly attemptSignal = signal<QuizAttempt | null>(null);
  readonly attempt = this.attemptSignal.asReadonly();

  readonly isActive = computed(() => this.attemptSignal()?.status === 'in-progress');
  readonly currentResult = computed(() => this.attemptSignal()?.result ?? null);

  constructor(private storage: StorageService, private bank: QuestionBankService) {
    const saved = this.storage.loadActiveQuiz();
    if (saved) this.attemptSignal.set(saved);
  }

  startNewQuiz(themeId?: string): { error?: string } {
    const allEligible = this.bank.validatedQuestions();
    const themes = this.bank.themes();
    const selectedTheme = themeId ? themes.find((t) => t.id === themeId) : undefined;
    const eligible = selectedTheme ? allEligible.filter((q) => q.themeIds.includes(selectedTheme.id)) : allEligible;
    const count = Math.min(12, eligible.length);

    if (count < 1) {
      return { error: selectedTheme
        ? `Aucune question validée disponible pour le thème « ${selectedTheme.title} ».`
        : `La banque contient ${eligible.length} question(s) validée(s). Il faut au moins 1 question pour générer un questionnaire.` };
    }
    if (!selectedTheme && eligible.length < 12) {
      return { error: `La banque contient ${eligible.length} question(s) validée(s). Il faut au moins 12 questions pour générer un questionnaire complet.` };
    }

    const settings = this.storage.loadSettings();
    const weak = new Set(settings.lastWeakThemeIds || []);
    const history = this.storage.loadQuizHistory();
    const recentIds = new Set<string>();
    for (const h of history.slice(0, 3)) for (const q of h.questions) recentIds.add(q.id);

    // Prefer questions not recently used; prefer weak themes slightly.
    const fresh = eligible.filter((q) => !recentIds.has(q.id));
    const pool = fresh.length >= count ? fresh : eligible;

    const picked = selectedTheme
      ? shuffle(pool).slice(0, count)
      : this.pickBalanced(pool, themes, weak, count);
    const prepared: PreparedQuestion[] = shuffle(picked).map((q) => prepareQuestion(q));

    const attempt: QuizAttempt = {
      id: uid('quiz'),
      createdAt: new Date().toISOString(),
      submittedAt: null,
      questions: prepared,
      answers: {},
      status: 'in-progress',
      result: null
    };
    for (const q of prepared) attempt.answers[q.id] = { questionId: q.id, selected: [] };

    this.attemptSignal.set(attempt);
    this.storage.saveActiveQuiz(attempt);
    return {};
  }

  private pickBalanced(pool: import('../models').Question[], themes: Theme[], weak: Set<string>, count: number): import('../models').Question[] {
    const byTheme = new Map<string, import('../models').Question[]>();
    for (const t of themes) byTheme.set(t.id, []);
    for (const q of pool) for (const tid of q.themeIds) { if (!byTheme.has(tid)) byTheme.set(tid, []); byTheme.get(tid)!.push(q); }
    for (const [k, arr] of byTheme) byTheme.set(k, shuffle(arr));

    const selected: import('../models').Question[] = [];
    const selectedIds = new Set<string>();
    const themeIds = themes.map((t) => t.id);

    // First pass: try to cover as many themes as possible (one per theme), prioritizing weak themes.
    const orderedThemes = [...themeIds].sort((a, b) => (weak.has(b) ? 1 : 0) - (weak.has(a) ? 1 : 0));
    for (const tid of orderedThemes) {
      if (selected.length >= count) break;
      const cand = (byTheme.get(tid) || []).find((q) => !selectedIds.has(q.id));
      if (cand) { selected.push(cand); selectedIds.add(cand.id); }
    }
    // Fill remaining.
    const rest = shuffle(pool.filter((q) => !selectedIds.has(q.id)));
    for (const q of rest) {
      if (selected.length >= count) break;
      selected.push(q); selectedIds.add(q.id);
    }
    return selected.slice(0, count);
  }

  setSingleAnswer(questionId: string, option: AnswerOptionId): void {
    this.updateAnswer(questionId, [option]);
  }

  toggleMultiAnswer(questionId: string, option: AnswerOptionId): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    const current = a.answers[questionId]?.selected ?? [];
    const next = current.includes(option) ? current.filter((x) => x !== option) : [...current, option];
    this.updateAnswer(questionId, next);
  }

  private updateAnswer(questionId: string, selected: AnswerOptionId[]): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    const updated: QuizAttempt = { ...a, answers: { ...a.answers, [questionId]: { questionId, selected } } };
    this.attemptSignal.set(updated);
    this.storage.saveActiveQuiz(updated);
  }

  submit(): QuizAttempt | null {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return a;
    const result = this.score(a);
    const finished: QuizAttempt = { ...a, status: 'submitted', submittedAt: new Date().toISOString(), result };
    this.attemptSignal.set(finished);
    this.storage.clearActiveQuiz();
    this.storage.addQuizToHistory(finished);

    // Save weak themes for adaptation
    const weak = result.byTheme.filter((t) => t.percent < 60).map((t) => t.themeId);
    this.storage.updateSettings({ lastWeakThemeIds: weak });
    return finished;
  }

  private score(a: QuizAttempt): QuizResult {
    const themes = this.bank.themes();
    const questions: QuestionResult[] = a.questions.map((q) => {
      const selected = a.answers[q.id]?.selected ?? [];
      const isCorrect = sameAnswerSet(selected, q.correctAnswers);
      return {
        questionId: q.id,
        question: q.question,
        affirmations: q.affirmations,
        options: q.options.map(o => ({...o})),
        optionOrder: q.optionOrder.slice(),
        selected: selected.slice(),
        correctAnswers: q.correctAnswers.slice(),
        isCorrect,
        optionExplanations: q.optionExplanations ? { ...q.optionExplanations } : undefined,
        explanation: q.explanation,
        trap: q.trap,
        source: q.source,
        themeIds: q.themeIds.slice(),
        type: q.type
      };
    });

    const total = questions.length;
    const correctCount = questions.filter((q) => q.isCorrect).length;
    const unansweredCount = questions.filter((q) => q.selected.length === 0).length;
    const incorrectCount = total - correctCount - unansweredCount;
    const scoreOn12 = correctCount; // 1 point per question, 12 questions
    const scoreOn20 = Math.round((correctCount / total) * 20 * 100) / 100;
    const percentage = Math.round((correctCount / total) * 10000) / 100;

    const byThemeMap = new Map<string, ThemeGap>();
    for (const q of questions) {
      for (const tid of q.themeIds) {
        if (!byThemeMap.has(tid)) {
          byThemeMap.set(tid, { themeId: tid, themeTitle: this.bank.getThemeTitle(tid), total: 0, correct: 0, percent: 0 });
        }
        const g = byThemeMap.get(tid)!;
        g.total++; if (q.isCorrect) g.correct++;
      }
    }
    for (const g of byThemeMap.values()) g.percent = g.total ? Math.round((g.correct / g.total) * 100) : 0;
    const themeOrder = new Map(themes.map((t, i) => [t.id, i]));
    const byTheme = Array.from(byThemeMap.values()).sort((a,b) => (themeOrder.get(a.themeId) ?? 999) - (themeOrder.get(b.themeId) ?? 999));

    const gaps: string[] = [];
    for (const g of byTheme) {
      if (g.percent < 60) gaps.push(`${g.themeTitle} (${g.correct}/${g.total})`);
    }
    // add specific notions from wrong answers
    for (const q of questions) {
      if (!q.isCorrect && q.trap) {
        gaps.push(`Piège à revoir : ${q.trap}`);
      }
    }

    return { scoreOn12, scoreOn20, percentage, total, correctCount, incorrectCount, unansweredCount, byTheme, gaps: gaps.slice(0, 12), questions };
  }

  abandon(): void {
    this.attemptSignal.set(null);
    this.storage.clearActiveQuiz();
  }

  viewAttempt(a: QuizAttempt): void { this.attemptSignal.set(a); }
  clearViewed(): void { if (this.attemptSignal()?.status !== 'in-progress') this.attemptSignal.set(null); }

  getProgress() {
    const a = this.attemptSignal();
    if (!a) return { answered: 0, total: 0 };
    const answered = a.questions.filter((q) => (a.answers[q.id]?.selected?.length ?? 0) > 0).length;
    return { answered, total: a.questions.length };
  }
}
