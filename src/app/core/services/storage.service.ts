import { Injectable } from '@angular/core';
import { AppSettings, DEFAULT_SETTINGS, QuizAttempt } from '../models';

const KEYS = {
  settings: 'ofppt_settings_v2',
  activeQuiz: 'ofppt_active_quiz_v2',
  quizHistory: 'ofppt_quiz_history_v2'
} as const;

function safeGet(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function safeSet(key: string, value: string): void { try { localStorage.setItem(key, value); } catch { /* ignore */ } }
function safeRemove(key: string): void { try { localStorage.removeItem(key); } catch { /* ignore */ } }
function parseJson<T>(raw: string | null, fallback: T): T { if (!raw) return fallback; try { return JSON.parse(raw) as T; } catch { return fallback; } }

@Injectable({ providedIn: 'root' })
export class StorageService {
  loadSettings(): AppSettings {
    const s = parseJson<Partial<AppSettings>>(safeGet(KEYS.settings), {});
    return { ...DEFAULT_SETTINGS, ...s, lastWeakThemeIds: Array.isArray(s.lastWeakThemeIds) ? s.lastWeakThemeIds : [] };
  }
  saveSettings(settings: AppSettings): void { safeSet(KEYS.settings, JSON.stringify(settings)); }
  updateSettings(patch: Partial<AppSettings>): AppSettings {
    const next = { ...this.loadSettings(), ...patch };
    this.saveSettings(next);
    return next;
  }

  loadActiveQuiz(): QuizAttempt | null {
    const a = parseJson<QuizAttempt | null>(safeGet(KEYS.activeQuiz), null);
    if (!a || !a.id || !Array.isArray(a.questions)) return null;
    return a;
  }
  saveActiveQuiz(a: QuizAttempt): void { safeSet(KEYS.activeQuiz, JSON.stringify(a)); }
  clearActiveQuiz(): void { safeRemove(KEYS.activeQuiz); }

  loadQuizHistory(): QuizAttempt[] {
    const list = parseJson<QuizAttempt[]>(safeGet(KEYS.quizHistory), []);
    if (!Array.isArray(list)) return [];
    return list.filter((a) => a && a.id && a.status === 'submitted')
      .sort((a,b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt));
  }
  saveQuizHistory(list: QuizAttempt[]): void { safeSet(KEYS.quizHistory, JSON.stringify(list.slice(0, 50))); }
  addQuizToHistory(a: QuizAttempt): void {
    const list = this.loadQuizHistory();
    const idx = list.findIndex(x => x.id === a.id);
    if (idx >= 0) list[idx] = a; else list.unshift(a);
    this.saveQuizHistory(list);
  }
  getQuizFromHistory(id: string): QuizAttempt | null { return this.loadQuizHistory().find(a => a.id === id) ?? null; }
  clearQuizHistory(): void { safeRemove(KEYS.quizHistory); }
}
