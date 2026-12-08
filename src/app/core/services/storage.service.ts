import { Injectable } from '@angular/core';
import { AppSettings, DEFAULT_SETTINGS, ExamAttempt, PracticeSession } from '../models';

const KEYS = {
  settings: 'ofppt_settings_v1',
  activeExam: 'ofppt_active_exam_v1',
  examHistory: 'ofppt_exam_history_v1',
  practice: 'ofppt_practice_v1'
} as const;

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  // ---- Settings ----
  loadSettings(): AppSettings {
    const stored = parseJson<Partial<AppSettings>>(safeGet(KEYS.settings), {});
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      examDurationMinutes: this.sanitizeDuration(stored.examDurationMinutes)
    };
  }

  saveSettings(settings: AppSettings): void {
    safeSet(KEYS.settings, JSON.stringify(settings));
  }

  updateSettings(patch: Partial<AppSettings>): AppSettings {
    const next = { ...this.loadSettings(), ...patch };
    if (patch.examDurationMinutes !== undefined) {
      next.examDurationMinutes = this.sanitizeDuration(patch.examDurationMinutes);
    }
    this.saveSettings(next);
    return next;
  }

  private sanitizeDuration(value: unknown): number {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return DEFAULT_SETTINGS.examDurationMinutes;
    // min 5 minutes, max 8 hours
    return Math.min(480, Math.max(5, Math.round(n)));
  }

  // ---- Active exam ----
  loadActiveExam(): ExamAttempt | null {
    const attempt = parseJson<ExamAttempt | null>(safeGet(KEYS.activeExam), null);
    if (!attempt || typeof attempt !== 'object') return null;
    if (!attempt.id || !Array.isArray(attempt.questions)) return null;
    return attempt;
  }

  saveActiveExam(attempt: ExamAttempt): void {
    safeSet(KEYS.activeExam, JSON.stringify(attempt));
  }

  clearActiveExam(): void {
    safeRemove(KEYS.activeExam);
  }

  // ---- Exam history ----
  loadExamHistory(): ExamAttempt[] {
    const list = parseJson<ExamAttempt[]>(safeGet(KEYS.examHistory), []);
    if (!Array.isArray(list)) return [];
    return list
      .filter((a) => a && typeof a === 'object' && a.id && a.status !== 'in-progress')
      .sort((a, b) => (b.submittedAt || b.createdAt).localeCompare(a.submittedAt || a.createdAt));
  }

  saveExamHistory(history: ExamAttempt[]): void {
    safeSet(KEYS.examHistory, JSON.stringify(history));
  }

  addExamToHistory(attempt: ExamAttempt): void {
    const history = this.loadExamHistory();
    const idx = history.findIndex((a) => a.id === attempt.id);
    if (idx >= 0) history[idx] = attempt;
    else history.unshift(attempt);
    // Keep a reasonable cap to avoid blowing up LocalStorage.
    this.saveExamHistory(history.slice(0, 50));
  }

  getExamFromHistory(id: string): ExamAttempt | null {
    return this.loadExamHistory().find((a) => a.id === id) ?? null;
  }

  clearExamHistory(): void {
    safeRemove(KEYS.examHistory);
  }

  // ---- Practice ----
  loadPracticeSession(): PracticeSession | null {
    return parseJson<PracticeSession | null>(safeGet(KEYS.practice), null);
  }

  savePracticeSession(session: PracticeSession): void {
    safeSet(KEYS.practice, JSON.stringify(session));
  }

  clearPracticeSession(): void {
    safeRemove(KEYS.practice);
  }

  clearAll(): void {
    safeRemove(KEYS.settings);
    safeRemove(KEYS.activeExam);
    safeRemove(KEYS.examHistory);
    safeRemove(KEYS.practice);
  }
}
