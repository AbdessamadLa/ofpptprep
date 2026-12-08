import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Question, Theme, Difficulty, QuestionType } from '../models';
import { isQuestionUsable, validateQuestionBank, ValidationReport } from './question-utils';
import { normalizeQuestion, normalizeTheme, extractQuestionsPayload } from './question-normalize';

export interface QuestionFilter {
  themeId?: string | 'all';
  difficulty?: Difficulty | 'all';
  type?: QuestionType | 'all';
}

@Injectable({ providedIn: 'root' })
export class QuestionBankService {
  private readonly themesSignal = signal<Theme[]>([]);
  private readonly questionsSignal = signal<Question[]>([]);
  private readonly loadedSignal = signal(false);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly reportSignal = signal<ValidationReport | null>(null);

  readonly themes = this.themesSignal.asReadonly();
  readonly questions = this.questionsSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly validationReport = this.reportSignal.asReadonly();

  readonly validatedQuestions = computed(() => {
    const themeIds = new Set(this.themesSignal().map((t) => t.id));
    return this.questionsSignal().filter((q) => isQuestionUsable(q, themeIds));
  });

  readonly validatedCount = computed(() => this.validatedQuestions().length);

  constructor(private http: HttpClient) {}

  async load(): Promise<void> {
    if (this.loadedSignal() || this.loadingSignal()) return;
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const [rawThemes, rawQuestionsPayload] = await Promise.all([
        this.fetchJson('data/themes.json'),
        this.fetchQuestionsPayload()
      ]);

      const themes = this.normalizeThemes(rawThemes);
      this.themesSignal.set(themes);

      const rawQuestions = extractQuestionsPayload(rawQuestionsPayload);
      const questions = rawQuestions
        .map((q) => normalizeQuestion(q))
        .filter((q): q is Question => q !== null);

      // Validate the normalized questions (internal schema) for a clean report.
      const report = validateQuestionBank(questions as unknown[], themes);
      this.reportSignal.set(report);

      this.questionsSignal.set(questions);
      this.loadedSignal.set(true);

      if (report.issues.length > 0) {
        console.warn('[Banque de questions] Problèmes de validation détectés:', report.issues.slice(0, 20));
      }
      const validated = questions.filter((q) => q.status === 'validated').length;
      console.info(`[Banque de questions] ${questions.length} question(s) chargée(s), ${validated} validée(s).`);
    } catch (err) {
      console.error('Erreur lors du chargement de la banque de questions', err);
      this.errorSignal.set(
        "Impossible de charger la banque de questions. Vérifiez que les fichiers data/themes.json et data/questions.json sont présents."
      );
      this.themesSignal.set(this.themesSignal().length ? this.themesSignal() : []);
      this.questionsSignal.set([]);
      this.loadedSignal.set(true);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  private async fetchJson(path: string): Promise<unknown> {
    return firstValueFrom(this.http.get<unknown>(path));
  }

  private async fetchQuestionsPayload(): Promise<unknown> {
    // Prefer the spec filename, then fall back to the real bank filename.
    try {
      return await this.fetchJson('data/questions.json');
    } catch {
      return await this.fetchJson('data/question-bank.json');
    }
  }

  private normalizeThemes(raw: unknown): Theme[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((t, i) => normalizeTheme(t, i))
      .filter((t): t is Theme => t !== null)
      .sort((a, b) => a.number - b.number);
  }

  /** Force reload (useful after replacing JSON files during development). */
  async reload(): Promise<void> {
    this.loadedSignal.set(false);
    await this.load();
  }

  getThemeById(id: string): Theme | undefined {
    return this.themesSignal().find((t) => t.id === id);
  }

  getThemeTitle(id: string): string {
    return this.getThemeById(id)?.title ?? id;
  }

  filterQuestions(filter: QuestionFilter): Question[] {
    const themeId = filter.themeId ?? 'all';
    const difficulty = filter.difficulty ?? 'all';
    const type = filter.type ?? 'all';
    return this.validatedQuestions().filter((q) => {
      if (themeId !== 'all' && !q.themeIds.includes(themeId)) return false;
      if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
      if (type !== 'all' && q.type !== type) return false;
      return true;
    });
  }

  countByTheme(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const t of this.themesSignal()) counts[t.id] = 0;
    for (const q of this.validatedQuestions()) {
      for (const tid of q.themeIds) {
        if (counts[tid] !== undefined) counts[tid]++;
      }
    }
    return counts;
  }
}
