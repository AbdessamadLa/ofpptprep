import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { PracticeService } from '../../core/services/practice.service';
import { AnswerOption, Difficulty, PracticeConfig, QuestionType } from '../../core/models';

@Component({
  selector: 'app-practice',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page-header">
      <p class="page-kicker">Mode entraînement</p>
      <h1 class="page-title">S'entraîner à son rythme</h1>
      <p class="page-subtitle">
        Choisissez vos filtres, répondez aux questions et consultez immédiatement la correction et l'explication.
        Aucun chronomètre n'est appliqué dans ce mode.
      </p>
    </div>

    @if (!bank.loaded()) {
      <div class="card"><div class="card-body"><p class="muted">Chargement de la banque de questions...</p></div></div>
    } @else {
      @if (bank.validatedCount() === 0) {
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>
            </svg>
          </div>
          <h3>Aucune question validée disponible</h3>
          <p>
            Le mode entraînement sera disponible dès que des questions validées seront ajoutées dans
            <code>public/data/questions.json</code>. La structure de la banque est prête.
          </p>
          <p style="margin-top: 14px;">
            <a routerLink="/" class="btn btn-secondary btn-sm">Retour à l'accueil</a>
          </p>
        </div>
      } @else {
        <div class="practice-layout">
          <div class="card config-card">
            <div class="card-body">
              <h2 class="section-title">Configurer une session</h2>
              <p class="section-subtitle">Laissez « Toutes » pour un entraînement mixte sur l'ensemble des thématiques et des niveaux.</p>

              <div class="form-group">
                <label class="form-label" for="theme">Thématique</label>
                <select id="theme" class="form-control" [(ngModel)]="config.themeId">
                  <option value="all">Toutes les thématiques (mixte)</option>
                  @for (t of bank.themes(); track t.id) {
                    <option [value]="t.id">{{ t.number }}. {{ t.title }}</option>
                  }
                </select>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="difficulty">Difficulté</label>
                  <select id="difficulty" class="form-control" [(ngModel)]="config.difficulty">
                    <option value="all">Toutes les difficultés (mixte)</option>
                    <option value="easy">Facile</option>
                    <option value="medium">Moyen</option>
                    <option value="hard">Difficile</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="type">Type de question</label>
                  <select id="type" class="form-control" [(ngModel)]="config.type">
                    <option value="all">Tous les types</option>
                    <option value="knowledge">Connaissance</option>
                    <option value="understanding">Compréhension</option>
                    <option value="application">Application</option>
                    <option value="analysis">Analyse</option>
                    <option value="tricky">Distinction fine</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="count">Nombre de questions</label>
                <input id="count" type="number" class="form-control" [(ngModel)]="config.count" min="1" [max]="availableCount()" />
                <span class="form-hint">{{ availableCount() }} question(s) disponible(s) avec ces filtres.</span>
              </div>

              @if (startError()) {
                <div class="alert alert-danger" style="margin-bottom: 16px;">{{ startError() }}</div>
              }

              <div class="config-actions">
                <button type="button" class="btn btn-primary" (click)="startSession()" [disabled]="availableCount() === 0">
                  Démarrer l'entraînement
                </button>
                @if (practice.session()) {
                  <button type="button" class="btn btn-ghost" (click)="practice.clear()">Effacer la session</button>
                }
              </div>
            </div>
          </div>

          <div class="session-area">
            @if (!practice.session()) {
              <div class="empty-state session-empty">
                <div class="empty-state-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>
                  </svg>
                </div>
                <h3>Prêt à vous entraîner</h3>
                <p>Configurez votre session à gauche, puis démarrez l'entraînement. La correction s'affichera après chaque réponse.</p>
              </div>
            } @else if (practice.session()!.completed) {
              <div class="card">
                <div class="card-body">
                  <p class="page-kicker">Session terminée</p>
                  <h2 class="section-title" style="font-size: 24px; margin-bottom: 8px;">Résumé de l'entraînement</h2>
                  <p class="section-subtitle">Voici votre résultat pour cette session. Vous pouvez relancer une nouvelle session avec les mêmes filtres ou en choisir d'autres.</p>

                  @if (practice.getSummary(); as s) {
                    <div class="summary-grid">
                      <div class="summary-item">
                        <p class="summary-value">{{ s.total }}</p>
                        <p class="summary-label">Questions</p>
                      </div>
                      <div class="summary-item correct">
                        <p class="summary-value">{{ s.correct }}</p>
                        <p class="summary-label">Bonnes réponses</p>
                      </div>
                      <div class="summary-item incorrect">
                        <p class="summary-value">{{ s.incorrect }}</p>
                        <p class="summary-label">Mauvaises réponses</p>
                      </div>
                      <div class="summary-item neutral">
                        <p class="summary-value">{{ s.unanswered }}</p>
                        <p class="summary-label">Sans réponse</p>
                      </div>
                    </div>
                  }

                  <div class="summary-actions">
                    <button type="button" class="btn btn-primary" (click)="restartSame()">Recommencer cette session</button>
                    <button type="button" class="btn btn-secondary" (click)="newSession()">Nouvelle session</button>
                  </div>
                </div>
              </div>
            } @else {
              <div class="card question-card">
                <div class="card-body">
                  @if (currentQuestion(); as q) {
                    <div class="question-top">
                      <div class="question-meta">
                        <span class="badge badge-neutral">Question {{ practice.session()!.currentIndex + 1 }} / {{ practice.session()!.questions.length }}</span>
                        <span class="badge badge-accent">{{ difficultyLabel(q.difficulty) }}</span>
                        <span class="badge badge-neutral">{{ typeLabel(q.type) }}</span>
                      </div>
                      <div class="progress-wrap">
                        <div class="progress-bar" aria-hidden="true">
                          <div class="progress-bar-fill" [style.width.%]="progressPercent()"></div>
                        </div>
                        <p class="progress-text">{{ answeredCount() }} / {{ practice.session()!.questions.length }} répondues</p>
                      </div>
                    </div>

                    <div class="question-theme">
                      @for (tid of q.themeIds; track tid) {
                        <span class="theme-tag">{{ bank.getThemeTitle(tid) }}</span>
                      }
                    </div>

                    <p class="question-text">{{ q.question }}</p>

                    <div class="options-list" role="radiogroup" aria-label="Choix de réponse">
                      @for (opt of q.optionOrder; track opt) {
                        <button
                          type="button"
                          class="option-btn"
                          [class.selected]="currentAnswer()?.selected === opt"
                          [class.correct]="isRevealed() && opt === q.correctAnswer"
                          [class.incorrect]="isRevealed() && currentAnswer()?.selected === opt && opt !== q.correctAnswer"
                          [class.dimmed]="isRevealed() && opt !== q.correctAnswer && currentAnswer()?.selected !== opt"
                          [disabled]="isRevealed()"
                          (click)="choose(opt)">
                          <span class="option-letter">{{ opt }}</span>
                          <span class="option-text">{{ q.options[opt] }}</span>
                          @if (isRevealed() && opt === q.correctAnswer) {
                            <span class="option-mark">Bonne réponse</span>
                          } @else if (isRevealed() && currentAnswer()?.selected === opt && opt !== q.correctAnswer) {
                            <span class="option-mark">Votre réponse</span>
                          }
                        </button>
                      }
                    </div>

                    @if (isRevealed()) {
                      <div class="feedback" [class.feedback-correct]="isCurrentCorrect()" [class.feedback-incorrect]="isCurrentIncorrect()" [class.feedback-neutral]="isCurrentUnanswered()">
                        <p class="feedback-title">
                          @if (isCurrentCorrect()) { Bonne réponse. }
                          @else if (isCurrentIncorrect()) { Mauvaise réponse. }
                          @else { Réponse affichée. }
                        </p>
                        <p class="feedback-answer">La bonne réponse est : <strong>{{ q.correctAnswer }}</strong></p>
                        <p class="feedback-explanation"><span class="feedback-label">Explication :</span> {{ q.explanation }}</p>
                        @if (q.source) {
                          <p class="feedback-source"><span class="feedback-label">Source :</span> {{ q.source }}</p>
                        }
                      </div>
                    } @else {
                      <div class="answer-hint">
                        <p>Sélectionnez une réponse pour afficher la correction.</p>
                        <button type="button" class="btn btn-ghost btn-sm" (click)="revealWithoutAnswer()">Voir la correction sans répondre</button>
                      </div>
                    }

                    <div class="question-nav">
                      <button type="button" class="btn btn-secondary" (click)="practice.prev()" [disabled]="practice.session()!.currentIndex === 0">Précédent</button>
                      <div class="question-nav-right">
                        <button type="button" class="btn btn-ghost" (click)="finishSession()">Terminer la session</button>
                        @if (practice.session()!.currentIndex < practice.session()!.questions.length - 1) {
                          <button type="button" class="btn btn-primary" (click)="practice.next()">Suivant</button>
                        } @else {
                          <button type="button" class="btn btn-primary" (click)="finishSession()">Voir le résumé</button>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }
    }
  `,
  styles: [`
    .practice-layout {
      display: grid;
      grid-template-columns: 340px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
    }
    .config-card { position: sticky; top: 24px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .config-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .session-empty { min-height: 320px; display: flex; flex-direction: column; justify-content: center; }
    .question-top { margin-bottom: 20px; }
    .question-meta { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .progress-wrap { display: flex; align-items: center; gap: 14px; }
    .progress-wrap .progress-bar { flex: 1; }
    .progress-text { font-size: 12px; color: var(--muted); white-space: nowrap; margin: 0; }
    .question-theme { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .theme-tag {
      font-size: 12px;
      color: var(--muted);
      line-height: 1.6;
    }
    .question-text {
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
    .option-btn:hover:not(:disabled) {
      background: var(--bg-muted);
      border-color: #9fbab3;
    }
    .option-btn.selected {
      border-color: var(--accent);
      background: var(--accent-soft);
      box-shadow: inset 0 0 0 1px var(--accent);
    }
    .option-btn.correct {
      border-color: var(--success-border);
      background: var(--success-soft);
      box-shadow: inset 0 0 0 1px var(--success-border);
    }
    .option-btn.incorrect {
      border-color: var(--danger-border);
      background: var(--danger-soft);
      box-shadow: inset 0 0 0 1px var(--danger-border);
    }
    .option-btn.dimmed { opacity: 0.75; }
    .option-btn:disabled { cursor: default; }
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
    .option-btn.correct .option-letter { background: #d9eee3; border-color: var(--success-border); color: var(--success); }
    .option-btn.incorrect .option-letter { background: #f8dddd; border-color: var(--danger-border); color: var(--danger); }
    :host-context([data-theme='dark']) .option-btn.selected .option-letter { background: #26423d; }
    :host-context([data-theme='dark']) .option-btn.correct .option-letter { background: #264338; }
    :host-context([data-theme='dark']) .option-btn.incorrect .option-letter { background: #4a2d30; }
    .option-text { flex: 1; padding-top: 3px; line-height: 1.7; }
    .option-mark {
      margin-left: auto;
      font-size: 12px;
      font-weight: 700;
      padding-top: 4px;
      white-space: nowrap;
    }
    .option-btn.correct .option-mark { color: var(--success); }
    .option-btn.incorrect .option-mark { color: var(--danger); }
    .feedback {
      margin-top: 20px;
      padding: 18px 20px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--bg-muted);
    }
    .feedback-correct { background: var(--success-soft); border-color: var(--success-border); }
    .feedback-incorrect { background: var(--danger-soft); border-color: var(--danger-border); }
    .feedback-neutral { background: var(--bg-muted); border-color: var(--border); }
    .feedback-title { font-weight: 700; margin-bottom: 6px; }
    .feedback-answer { margin-bottom: 10px; color: var(--text-soft); }
    .feedback-explanation, .feedback-source { color: var(--text-soft); line-height: 1.75; margin-top: 6px; }
    .feedback-label { font-weight: 600; color: var(--text); }
    .answer-hint {
      margin-top: 20px;
      padding: 14px 0 0;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      color: var(--muted);
      font-size: 14px;
    }
    .question-nav {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .question-nav-right { display: flex; gap: 10px; flex-wrap: wrap; }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin: 24px 0;
    }
    .summary-item {
      padding: 20px;
      border-radius: 12px;
      background: var(--bg-muted);
      border: 1px solid var(--border);
    }
    .summary-item.correct { background: var(--success-soft); border-color: var(--success-border); }
    .summary-item.incorrect { background: var(--danger-soft); border-color: var(--danger-border); }
    .summary-item.neutral { background: var(--bg-muted); }
    .summary-value { font-size: 28px; font-weight: 700; margin-bottom: 4px; }
    .summary-label { font-size: 13px; color: var(--muted); }
    .summary-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    @media (max-width: 1100px) {
      .practice-layout { grid-template-columns: 1fr; }
      .config-card { position: static; }
    }
    @media (max-width: 700px) {
      .form-row { grid-template-columns: 1fr; gap: 0; }
      .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .question-text { font-size: 17px; }
    }
    @media (max-width: 480px) {
      .summary-grid { grid-template-columns: 1fr; }
      .question-nav { flex-direction: column; align-items: stretch; }
      .question-nav-right { flex-direction: column; }
    }
  `]
})
export class PracticeComponent {
  config: PracticeConfig = {
    themeId: 'all',
    difficulty: 'all',
    type: 'all',
    count: 10
  };

  startError = signal<string | null>(null);

  constructor(public bank: QuestionBankService, public practice: PracticeService) {}

  availableCount(): number {
    return this.bank.filterQuestions({
      themeId: this.config.themeId,
      difficulty: this.config.difficulty,
      type: this.config.type
    }).length;
  }

  startSession(): void {
    this.startError.set(null);
    const pool = this.bank.validatedQuestions();
    const result = this.practice.start(this.config, pool);
    if (result.error) {
      this.startError.set(result.error);
    }
  }

  currentQuestion() {
    const s = this.practice.session();
    if (!s) return null;
    return s.questions[s.currentIndex] ?? null;
  }

  currentAnswer() {
    const s = this.practice.session();
    const q = this.currentQuestion();
    if (!s || !q) return null;
    return s.answers[q.id] ?? null;
  }

  isRevealed(): boolean {
    return this.currentAnswer()?.revealed ?? false;
  }

  choose(option: AnswerOption): void {
    const q = this.currentQuestion();
    if (!q) return;
    this.practice.selectAnswer(q.id, option);
  }

  revealWithoutAnswer(): void {
    const q = this.currentQuestion();
    if (!q) return;
    this.practice.reveal(q.id);
  }

  progressPercent(): number {
    const s = this.practice.session();
    if (!s || s.questions.length === 0) return 0;
    return ((s.currentIndex + 1) / s.questions.length) * 100;
  }

  answeredCount(): number {
    const s = this.practice.session();
    if (!s) return 0;
    return s.questions.filter((q) => s.answers[q.id]?.selected !== null && s.answers[q.id]?.selected !== undefined).length;
  }

  isCurrentCorrect(): boolean {
    const q = this.currentQuestion();
    const a = this.currentAnswer();
    return !!q && !!a && a.selected !== null && a.selected === q.correctAnswer;
  }

  isCurrentIncorrect(): boolean {
    const q = this.currentQuestion();
    const a = this.currentAnswer();
    return !!q && !!a && a.selected !== null && a.selected !== q.correctAnswer;
  }

  isCurrentUnanswered(): boolean {
    const a = this.currentAnswer();
    return !!a && a.selected === null;
  }

  finishSession(): void {
    this.practice.finish();
  }

  restartSame(): void {
    this.practice.restart();
  }

  newSession(): void {
    this.practice.clear();
  }

  difficultyLabel(d: Difficulty): string {
    switch (d) {
      case 'easy': return 'Facile';
      case 'medium': return 'Moyen';
      case 'hard': return 'Difficile';
    }
  }

  typeLabel(t: QuestionType): string {
    switch (t) {
      case 'knowledge': return 'Connaissance';
      case 'understanding': return 'Compréhension';
      case 'application': return 'Application';
      case 'analysis': return 'Analyse';
      case 'tricky': return 'Distinction fine';
    }
  }
}

