import { Injectable, signal, computed, OnDestroy } from '@angular/core';
import { ExamAttempt, AnswerOption, Theme } from '../models';
import { StorageService } from './storage.service';
import { QuestionBankService } from './question-bank.service';
import { ExamEngineService, ExamGenerationResult } from './exam-engine.service';
import { ScoringService } from './scoring.service';

@Injectable({ providedIn: 'root' })
export class ExamSessionService implements OnDestroy {
  private readonly attemptSignal = signal<ExamAttempt | null>(null);
  private readonly nowSignal = signal<number>(Date.now());
  private tickHandle: number | null = null;

  readonly attempt = this.attemptSignal.asReadonly();

  readonly remainingMs = computed(() => {
    const a = this.attemptSignal();
    if (!a) return 0;
    return Math.max(0, new Date(a.deadlineAt).getTime() - this.nowSignal());
  });

  readonly remainingSeconds = computed(() => Math.ceil(this.remainingMs() / 1000));

  readonly isExpired = computed(() => {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return false;
    return this.remainingMs() <= 0;
  });

  readonly isActive = computed(() => this.attemptSignal()?.status === 'in-progress');

  constructor(
    private storage: StorageService,
    private bank: QuestionBankService,
    private engine: ExamEngineService,
    private scoring: ScoringService
  ) {
    // Restore active exam on service creation.
    const saved = this.storage.loadActiveExam();
    if (saved) {
      this.attemptSignal.set(saved);
      if (saved.status === 'in-progress') {
        // If already expired, auto-submit (themes may not be loaded yet; titles fallback to IDs).
        if (new Date(saved.deadlineAt).getTime() <= Date.now()) {
          // Defer to allow app to boot; will also be handled by ensureTicking/checkExpiry.
          setTimeout(() => this.checkExpiry(), 0);
        } else {
          this.startTicking();
        }
      }
    }
  }

  /** Check deadline and auto-submit if expired. Safe to call multiple times. */
  checkExpiry(): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    if (new Date(a.deadlineAt).getTime() <= Date.now()) {
      this.submitInternal('expired');
    }
  }

  ngOnDestroy(): void {
    this.stopTicking();
  }

  /** Start a new exam. Replaces any in-progress exam (caller should confirm). */
  startNewExam(durationMinutes: number): ExamGenerationResult {
    const eligible = this.bank.validatedQuestions();
    const themes = this.bank.themes();
    const history = this.storage.loadExamHistory();
    const recentIds = this.engine.getRecentQuestionIds(history, 3);

    const result = this.engine.generateExam(eligible, themes, {
      questionCount: 100,
      durationMinutes,
      recentQuestionIds: recentIds
    });

    if (!result.attempt) return result;

    this.attemptSignal.set(result.attempt);
    this.storage.saveActiveExam(result.attempt);
    this.storage.updateSettings({ examDurationMinutes: durationMinutes });
    this.startTicking();
    return result;
  }

  /** Resume ticking for an in-progress exam (e.g. after navigation). */
  ensureTicking(): void {
    const a = this.attemptSignal();
    if (a && a.status === 'in-progress') {
      if (new Date(a.deadlineAt).getTime() <= Date.now()) {
        this.submitInternal('expired');
      } else {
        this.startTicking();
      }
    }
  }

  refreshNow(): void {
    this.nowSignal.set(Date.now());
    if (this.isExpired()) {
      this.submitInternal('expired');
    }
  }

  private startTicking(): void {
    if (this.tickHandle !== null) return;
    this.tickHandle = window.setInterval(() => {
      this.nowSignal.set(Date.now());
      const a = this.attemptSignal();
      if (!a || a.status !== 'in-progress') {
        this.stopTicking();
        return;
      }
      if (new Date(a.deadlineAt).getTime() <= Date.now()) {
        this.submitInternal('expired');
      }
    }, 1000);
  }

  private stopTicking(): void {
    if (this.tickHandle !== null) {
      window.clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  selectAnswer(questionId: string, option: AnswerOption): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    const current = a.answers[questionId] ?? { questionId, selected: null, markedForReview: false };
    const updated: ExamAttempt = {
      ...a,
      answers: {
        ...a.answers,
        [questionId]: { ...current, selected: option }
      }
    };
    this.attemptSignal.set(updated);
    this.storage.saveActiveExam(updated);
  }

  toggleReview(questionId: string): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    const current = a.answers[questionId] ?? { questionId, selected: null, markedForReview: false };
    const updated: ExamAttempt = {
      ...a,
      answers: {
        ...a.answers,
        [questionId]: { ...current, markedForReview: !current.markedForReview }
      }
    };
    this.attemptSignal.set(updated);
    this.storage.saveActiveExam(updated);
  }

  clearAnswer(questionId: string): void {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return;
    const current = a.answers[questionId];
    if (!current) return;
    const updated: ExamAttempt = {
      ...a,
      answers: {
        ...a.answers,
        [questionId]: { ...current, selected: null }
      }
    };
    this.attemptSignal.set(updated);
    this.storage.saveActiveExam(updated);
  }

  /** Manual submit. Returns the submitted attempt. */
  submit(): ExamAttempt | null {
    return this.submitInternal('submitted');
  }

  private submitInternal(reason: 'submitted' | 'expired'): ExamAttempt | null {
    const a = this.attemptSignal();
    if (!a || a.status !== 'in-progress') return a;
    this.stopTicking();
    const submittedAt = reason === 'expired'
      ? new Date(new Date(a.deadlineAt).getTime())
      : new Date();
    const themes: Theme[] = this.bank.themes();
    const result = this.scoring.scoreExam(a, themes, submittedAt);
    const finished: ExamAttempt = {
      ...a,
      status: reason === 'expired' ? 'expired' : 'submitted',
      submittedAt: submittedAt.toISOString(),
      result
    };
    this.attemptSignal.set(finished);
    this.storage.saveActiveExam(finished); // keep as last exam reference
    this.storage.addExamToHistory(finished);
    this.storage.clearActiveExam();
    // But keep the finished attempt in signal so results page can show it.
    this.attemptSignal.set(finished);
    return finished;
  }

  discardActiveExam(): void {
    this.stopTicking();
    this.attemptSignal.set(null);
    this.storage.clearActiveExam();
  }

  /** Load a historical attempt into view (read-only). */
  viewAttempt(attempt: ExamAttempt): void {
    this.stopTicking();
    this.attemptSignal.set(attempt);
  }

  clearViewedAttempt(): void {
    // Only clear from signal if it's not an active in-progress exam.
    const a = this.attemptSignal();
    if (a && a.status === 'in-progress') return;
    this.attemptSignal.set(null);
  }

  getAnswer(questionId: string) {
    return this.attemptSignal()?.answers[questionId] ?? null;
  }

  getProgress(): { answered: number; unanswered: number; marked: number; total: number } {
    const a = this.attemptSignal();
    if (!a) return { answered: 0, unanswered: 0, marked: 0, total: 0 };
    const total = a.questions.length;
    let answered = 0;
    let marked = 0;
    for (const q of a.questions) {
      const ans = a.answers[q.id];
      if (ans?.selected) answered++;
      if (ans?.markedForReview) marked++;
    }
    return { answered, unanswered: total - answered, marked, total };
  }
}

