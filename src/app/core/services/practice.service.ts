import { Injectable, signal } from '@angular/core';
import { PracticeSession, PracticeConfig, PreparedQuestion, AnswerOption, Question } from '../models';
import { prepareQuestion, shuffle, uid } from './question-utils';
import { StorageService } from './storage.service';

export interface PracticeStartResult {
  session: PracticeSession | null;
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class PracticeService {
  private readonly sessionSignal = signal<PracticeSession | null>(null);
  readonly session = this.sessionSignal.asReadonly();

  constructor(private storage: StorageService) {
    const saved = this.storage.loadPracticeSession();
    if (saved) this.sessionSignal.set(saved);
  }

  start(config: PracticeConfig, pool: Question[]): PracticeStartResult {
    const filtered = pool.filter((q) => {
      if (config.themeId !== 'all' && !q.themeIds.includes(config.themeId)) return false;
      if (config.difficulty !== 'all' && q.difficulty !== config.difficulty) return false;
      if (config.type !== 'all' && q.type !== config.type) return false;
      return true;
    });

    if (filtered.length === 0) {
      return { session: null, error: 'Aucune question validée ne correspond aux filtres sélectionnés.' };
    }

    const count = Math.min(Math.max(1, config.count), filtered.length);
    const picked = shuffle(filtered).slice(0, count);
    const prepared: PreparedQuestion[] = picked.map((q) => prepareQuestion(q));

    const session: PracticeSession = {
      id: uid('practice'),
      createdAt: new Date().toISOString(),
      config: { ...config, count },
      questions: prepared,
      answers: {},
      currentIndex: 0,
      completed: false
    };
    for (const q of prepared) {
      session.answers[q.id] = { questionId: q.id, selected: null, revealed: false };
    }

    this.sessionSignal.set(session);
    this.storage.savePracticeSession(session);
    return { session };
  }

  selectAnswer(questionId: string, option: AnswerOption): void {
    const s = this.sessionSignal();
    if (!s || s.completed) return;
    const current = s.answers[questionId] ?? { questionId, selected: null, revealed: false };
    if (current.revealed) return; // lock after reveal? better allow seeing but keep revealed
    const next: PracticeSession = {
      ...s,
      answers: { ...s.answers, [questionId]: { ...current, selected: option, revealed: true } }
    };
    this.sessionSignal.set(next);
    this.storage.savePracticeSession(next);
  }

  reveal(questionId: string): void {
    const s = this.sessionSignal();
    if (!s) return;
    const current = s.answers[questionId] ?? { questionId, selected: null, revealed: false };
    const next: PracticeSession = {
      ...s,
      answers: { ...s.answers, [questionId]: { ...current, revealed: true } }
    };
    this.sessionSignal.set(next);
    this.storage.savePracticeSession(next);
  }

  goTo(index: number): void {
    const s = this.sessionSignal();
    if (!s) return;
    const clamped = Math.max(0, Math.min(index, s.questions.length - 1));
    this.sessionSignal.set({ ...s, currentIndex: clamped });
    this.storage.savePracticeSession({ ...s, currentIndex: clamped });
  }

  next(): void {
    const s = this.sessionSignal();
    if (!s) return;
    this.goTo(s.currentIndex + 1);
  }

  prev(): void {
    const s = this.sessionSignal();
    if (!s) return;
    this.goTo(s.currentIndex - 1);
  }

  finish(): void {
    const s = this.sessionSignal();
    if (!s) return;
    const next = { ...s, completed: true };
    this.sessionSignal.set(next);
    this.storage.savePracticeSession(next);
  }

  restart(): void {
    const s = this.sessionSignal();
    if (!s) return;
    const reset: PracticeSession = {
      ...s,
      answers: Object.fromEntries(s.questions.map((q) => [q.id, { questionId: q.id, selected: null, revealed: false }])),
      currentIndex: 0,
      completed: false
    };
    this.sessionSignal.set(reset);
    this.storage.savePracticeSession(reset);
  }

  clear(): void {
    this.sessionSignal.set(null);
    this.storage.clearPracticeSession();
  }

  getSummary() {
    const s = this.sessionSignal();
    if (!s) return null;
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    for (const q of s.questions) {
      const a = s.answers[q.id];
      if (!a || a.selected === null) {
        unanswered++;
      } else if (a.selected === q.correctAnswer) {
        correct++;
      } else {
        incorrect++;
      }
    }
    return { correct, incorrect, unanswered, total: s.questions.length };
  }
}
