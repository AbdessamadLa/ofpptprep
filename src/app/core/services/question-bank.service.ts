import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Question, Theme } from '../models';
import { isQuestionUsable, validateQuestionBank, ValidationReport } from './question-utils';
import { normalizeQuestion, normalizeTheme, extractQuestionsPayload } from './question-normalize';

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
      const rawThemes = await firstValueFrom(this.http.get<unknown>('data/themes.json')).catch(() => []);
      const themes = Array.isArray(rawThemes)
        ? rawThemes.map((t, i) => normalizeTheme(t, i)).filter((t): t is Theme => t !== null).sort((a, b) => a.number - b.number)
        : [];
      this.themesSignal.set(themes);

      let rawPayload: unknown = [];
      try { rawPayload = await firstValueFrom(this.http.get<unknown>('data/questions.json')); }
      catch { rawPayload = await firstValueFrom(this.http.get<unknown>('data/question-bank.json')).catch(() => []); }

      const rawQuestions = extractQuestionsPayload(rawPayload);
      const questions = rawQuestions.map((q) => normalizeQuestion(q)).filter((q): q is Question => q !== null);
      this.questionsSignal.set(questions);
      this.reportSignal.set(validateQuestionBank(questions as unknown[], themes));
      this.loadedSignal.set(true);
      console.info(`[Banque] ${questions.length} chargée(s), ${questions.filter(q => q.status === 'validated').length} validée(s).`);
    } catch (err) {
      console.error('Erreur chargement banque', err);
      this.errorSignal.set('Impossible de charger la banque de questions.');
      this.questionsSignal.set([]);
      this.loadedSignal.set(true);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  getThemeTitle(id: string): string { return this.themesSignal().find((t) => t.id === id)?.title ?? id; }
  getThemeById(id: string): Theme | undefined { return this.themesSignal().find((t) => t.id === id); }
}
