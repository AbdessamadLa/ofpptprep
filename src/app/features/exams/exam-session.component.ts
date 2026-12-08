import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ExamSessionService } from '../../core/services/exam-session.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { AnswerOption } from '../../core/models';

@Component({
  selector: 'app-exam-session',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (!examSession.attempt() || examSession.attempt()!.status !== 'in-progress') {
      <div class="page-header">
        <p class="page-kicker">Examens</p>
        <h1 class="page-title">Aucune session en cours</h1>
        <p class="page-subtitle">Il n'y a pas d'examen en cours. Lancez un nouvel examen depuis la page Examens.</p>
      </div>
      <a routerLink="/examens" class="btn btn-primary">Aller aux examens</a>
    } @else {
      <div class="exam-session">
        <div class="session-top">
          <div>
            <p class="page-kicker">Session d'examen</p>
            <h1 class="session-title">Examen de préparation</h1>
            <p class="session-meta">100 questions · Barème +1 / −1 / 0 · Réponse E : « Aucune des réponses ci-dessus n'est correcte »</p>
          </div>
          <div class="timer-box" [class.timer-warning]="remainingSeconds() <= 300 && remainingSeconds() > 60" [class.timer-danger]="remainingSeconds() <= 60">
            <p class="timer-label">Temps restant</p>
            <p class="timer-value" aria-live="polite">{{ formatTime(remainingSeconds()) }}</p>
          </div>
        </div>

        <div class="session-layout">
          <div class="card question-panel">
            <div class="card-body">
              @if (currentQuestion(); as q) {
                <div class="q-top">
                  <div class="q-meta">
                    <span class="badge badge-neutral">Question {{ currentIndex() + 1 }} / {{ total() }}</span>
                    @if (currentAnswer()?.markedForReview) {
                      <span class="badge badge-warning">Marquée pour révision</span>
                    }
                    @if (currentAnswer()?.selected) {
                      <span class="badge badge-success">Répondue</span>
                    } @else {
                      <span class="badge badge-neutral">Sans réponse</span>
                    }
                  </div>
                  <p class="q-theme">Thématique : {{ themeLabel(q.themeIds) }}</p>
                </div>

                <p class="q-text">{{ q.question }}</p>

                <div class="options-list" role="radiogroup" aria-label="Choix de réponse">
                  @for (opt of q.optionOrder; track opt) {
                    <button
                      type="button"
                      class="option-btn"
                      [class.selected]="currentAnswer()?.selected === opt"
                      (click)="select(opt)">
                      <span class="option-letter">{{ opt }}</span>
                      <span class="option-text">{{ q.options[opt] }}</span>
                    </button>
                  }
                </div>

                <div class="q-actions">
                  <div class="q-actions-left">
                    <button type="button" class="btn btn-secondary" (click)="prev()" [disabled]="currentIndex() === 0">Précédent</button>
                    <button type="button" class="btn btn-secondary" (click)="next()" [disabled]="currentIndex() >= total() - 1">Suivant</button>
                  </div>
                  <div class="q-actions-right">
                    <button type="button" class="btn btn-ghost" (click)="toggleReview()">
                      {{ currentAnswer()?.markedForReview ? 'Retirer le marquage' : 'Marquer pour révision' }}
                    </button>
                    @if (currentAnswer()?.selected) {
                      <button type="button" class="btn btn-ghost" (click)="clearAnswer()">Effacer la réponse</button>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="card nav-panel">
            <div class="card-body">
              <div class="nav-panel-header">
                <h2 class="section-title">Navigation</h2>
                <p class="nav-progress">{{ progress().answered }} / {{ progress().total }} répondues</p>
              </div>

              <div class="legend">
                <span class="legend-item"><span class="dot dot-current"></span>Actuelle</span>
                <span class="legend-item"><span class="dot dot-answered"></span>Répondue</span>
                <span class="legend-item"><span class="dot dot-review"></span>À réviser</span>
                <span class="legend-item"><span class="dot dot-unanswered"></span>Sans réponse</span>
              </div>

              <div class="q-grid" aria-label="Navigation des questions">
                @for (q of examSession.attempt()!.questions; track q.id; let i = $index) {
                  <button
                    type="button"
                    class="q-num"
                    [class.current]="i === currentIndex()"
                    [class.answered]="isAnswered(q.id)"
                    [class.review]="isMarked(q.id)"
                    [class.answered-review]="isAnswered(q.id) && isMarked(q.id)"
                    (click)="goTo(i)"
                    [attr.aria-label]="'Question ' + (i + 1)"
                    [attr.aria-current]="i === currentIndex() ? 'true' : null">
                    {{ i + 1 }}
                  </button>
                }
              </div>

              <div class="submit-block">
                <p class="submit-note">
                  @if (progress().unanswered > 0) {
                    <strong>{{ progress().unanswered }}</strong> question(s) sans réponse. Les questions sans réponse rapportent 0 point.
                  } @else {
                    Toutes les questions ont une réponse.
                  }
                </p>
                <button type="button" class="btn btn-primary submit-btn" (click)="confirmSubmit()">Terminer l'examen</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .session-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }
    .session-title {
      font-size: 30px;
      margin-bottom: 6px;
    }
    .session-meta {
      color: var(--muted);
      font-size: 14px;
      line-height: 1.7;
    }
    .timer-box {
      min-width: 180px;
      padding: 16px 20px;
      border-radius: 14px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      box-shadow: var(--shadow);
      text-align: center;
    }
    .timer-label {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .timer-value {
      font-size: 30px;
      font-weight: 800;
      color: var(--text);
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
    }
    .timer-box.timer-warning { border-color: var(--warning-border); background: var(--warning-soft); }
    .timer-box.timer-warning .timer-value { color: var(--warning); }
    .timer-box.timer-danger { border-color: var(--danger-border); background: var(--danger-soft); }
    .timer-box.timer-danger .timer-value { color: var(--danger); }
    .session-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: 24px;
      align-items: start;
    }
    .q-top { margin-bottom: 20px; }
    .q-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
    .q-theme { font-size: 13px; color: var(--muted); line-height: 1.7; }
    .q-text {
      font-size: 19px;
      line-height: 1.75;
      color: var(--text);
      margin-bottom: 24px;
      font-weight: 500;
    }
    .options-list { display: flex; flex-direction: column; gap: 10px; }
    .option-btn {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      width: 100%;
      padding: 14px 16px;
      border: 1px solid var(--border-strong);
      border-radius: 12px;
      background: var(--bg-elevated);
      color: var(--text);
      text-align: left;
      cursor: pointer;
      transition: background-color var(--transition), border-color var(--transition), box-shadow var(--transition);
      font-family: inherit;
      font-size: 14px;
    }
    .option-btn:hover {
      background: var(--bg-muted);
      border-color: #9fbab3;
    }
    .option-btn.selected {
      border-color: var(--accent);
      background: var(--accent-soft);
      box-shadow: inset 0 0 0 1px var(--accent);
    }
    .option-letter {
      width: 30px;
      height: 30px;
      flex: 0 0 30px;
      border-radius: 8px;
      background: var(--bg-muted);
      border: 1px solid var(--border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
      color: var(--text-soft);
    }
    .option-btn.selected .option-letter { background: #d7ebe6; border-color: #b9d9d2; color: var(--accent); }
    :host-context([data-theme='dark']) .option-btn.selected .option-letter { background: #26423d; }
    .option-text { flex: 1; padding-top: 3px; line-height: 1.7; }
    .q-actions {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .q-actions-left, .q-actions-right { display: flex; gap: 10px; flex-wrap: wrap; }
    .nav-panel .card-body { padding: 22px; }
    .nav-panel-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }
    .nav-progress { font-size: 13px; color: var(--muted); margin: 0; }
    .legend {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 12px;
      margin-bottom: 18px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border);
    }
    .legend-item { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); }
    .dot { width: 12px; height: 12px; border-radius: 4px; border: 1px solid var(--border-strong); background: var(--bg-muted); }
    .dot-current { background: var(--accent); border-color: var(--accent); }
    .dot-answered { background: #d9eee3; border-color: #9fcdb4; }
    .dot-review { background: #fbf0cc; border-color: #e4cd7a; }
    .dot-unanswered { background: var(--bg-muted); border-color: var(--border-strong); }
    :host-context([data-theme='dark']) .dot-answered { background: #264338; border-color: #3f6a57; }
    :host-context([data-theme='dark']) .dot-review { background: #4a3f1f; border-color: #7a6732; }
    .q-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 8px;
    }
    .q-num {
      min-height: 40px;
      border-radius: 9px;
      border: 1px solid var(--border-strong);
      background: var(--bg-muted);
      color: var(--text-soft);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
      transition: all var(--transition);
    }
    .q-num:hover { border-color: #9fbab3; background: var(--bg-elevated); }
    .q-num.answered { background: #e3f2ea; border-color: #b9dcc9; color: #1f6a48; }
    .q-num.review { background: #fbf4da; border-color: #ecd98f; color: #8a6512; }
    .q-num.answered-review { background: #efe8c9; border-color: #d8c56f; color: #6f5a10; box-shadow: inset 0 0 0 1px #d8c56f; }
    .q-num.current {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
      box-shadow: 0 0 0 2px var(--accent-soft);
    }
    :host-context([data-theme='dark']) .q-num.answered { background: #223a31; border-color: #3f6a57; color: #8fd8b3; }
    :host-context([data-theme='dark']) .q-num.review { background: #3f361d; border-color: #756230; color: #ecd07a; }
    :host-context([data-theme='dark']) .q-num.answered-review { background: #3f3a20; border-color: #8a7a3a; color: #ecd07a; }
    .submit-block {
      margin-top: 20px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
    }
    .submit-note { font-size: 13px; color: var(--muted); margin-bottom: 14px; line-height: 1.7; }
    .submit-btn { width: 100%; }
    @media (max-width: 1100px) {
      .session-layout { grid-template-columns: 1fr; }
      .nav-panel { order: 2; }
    }
    @media (max-width: 700px) {
      .session-title { font-size: 26px; }
      .timer-box { width: 100%; }
      .q-text { font-size: 17px; }
      .q-actions { flex-direction: column; align-items: stretch; }
      .q-actions-left, .q-actions-right { width: 100%; }
      .q-actions-left .btn, .q-actions-right .btn { flex: 1; }
    }
  `]
})
export class ExamSessionComponent implements OnInit, OnDestroy {
  currentIndex = signal(0);

  total = computed(() => this.examSession.attempt()?.questions.length ?? 0);
  remainingSeconds = computed(() => this.examSession.remainingSeconds());

  constructor(
    public examSession: ExamSessionService,
    public bank: QuestionBankService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const a = this.examSession.attempt();
    if (!a) {
      this.router.navigate(['/examens']);
      return;
    }
    if (a.status !== 'in-progress') {
      // If already finished, go to results.
      if (a.result) {
        this.router.navigate(['/examens/resultats', a.id]);
      } else {
        this.router.navigate(['/examens']);
      }
      return;
    }
    this.examSession.ensureTicking();
    // If expired on arrival, service will auto-submit; watch for it.
    this.watchForSubmission();
  }

  private watchHandle: number | null = null;

  ngOnDestroy(): void {
    if (this.watchHandle !== null) {
      window.clearInterval(this.watchHandle);
      this.watchHandle = null;
    }
  }

  private watchForSubmission(): void {
    if (this.watchHandle !== null) return;
    // Service handles auto-submit on deadline. This watcher detects the transition and navigates to results.
    this.watchHandle = window.setInterval(() => {
      const a = this.examSession.attempt();
      if (a && a.status !== 'in-progress') {
        if (this.watchHandle !== null) {
          window.clearInterval(this.watchHandle);
          this.watchHandle = null;
        }
        this.router.navigate(['/examens/resultats', a.id]);
      }
    }, 1000);
  }

  currentQuestion() {
    const a = this.examSession.attempt();
    if (!a) return null;
    return a.questions[this.currentIndex()] ?? null;
  }

  currentAnswer() {
    const q = this.currentQuestion();
    if (!q) return null;
    return this.examSession.getAnswer(q.id);
  }

  select(option: AnswerOption): void {
    const q = this.currentQuestion();
    if (!q) return;
    this.examSession.selectAnswer(q.id, option);
  }

  clearAnswer(): void {
    const q = this.currentQuestion();
    if (!q) return;
    this.examSession.clearAnswer(q.id);
  }

  toggleReview(): void {
    const q = this.currentQuestion();
    if (!q) return;
    this.examSession.toggleReview(q.id);
  }

  goTo(index: number): void {
    if (index < 0 || index >= this.total()) return;
    this.currentIndex.set(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  next(): void {
    this.goTo(this.currentIndex() + 1);
  }

  prev(): void {
    this.goTo(this.currentIndex() - 1);
  }

  isAnswered(questionId: string): boolean {
    const a = this.examSession.getAnswer(questionId);
    return !!a && a.selected !== null;
  }

  isMarked(questionId: string): boolean {
    const a = this.examSession.getAnswer(questionId);
    return !!a && a.markedForReview;
  }

  progress() {
    return this.examSession.getProgress();
  }

  themeLabel(themeIds: string[]): string {
    return themeIds.map((id) => this.bank.getThemeTitle(id)).join(' · ');
  }

  confirmSubmit(): void {
    const p = this.progress();
    let message = "Êtes-vous sûr de vouloir terminer l'examen ? Vous ne pourrez plus modifier vos réponses après la soumission.";
    if (p.unanswered > 0) {
      message = `Il reste ${p.unanswered} question(s) sans réponse (0 point). ` + message;
    }
    const ok = window.confirm(message);
    if (!ok) return;
    const finished = this.examSession.submit();
    if (finished) {
      this.router.navigate(['/examens/resultats', finished.id]);
    }
  }

  formatTime(totalSeconds: number): string {
    const s = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
}

