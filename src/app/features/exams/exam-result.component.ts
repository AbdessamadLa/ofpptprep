import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { StorageService } from '../../core/services/storage.service';
import { ExamSessionService } from '../../core/services/exam-session.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { ExamAttempt, QuestionResult } from '../../core/models';

@Component({
  selector: 'app-exam-result',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    @if (!attempt()) {
      <div class="page-header">
        <p class="page-kicker">Résultats</p>
        <h1 class="page-title">Résultat introuvable</h1>
        <p class="page-subtitle">Cet examen n'a pas été trouvé dans l'historique de ce navigateur.</p>
      </div>
      <a routerLink="/examens" class="btn btn-primary">Retour aux examens</a>
    } @else {
      <div class="page-header result-header">
        <div>
          <p class="page-kicker">Résultats de l'examen</p>
          <h1 class="page-title">Votre résultat</h1>
          <p class="page-subtitle">
            Examen du {{ attempt()!.submittedAt || attempt()!.createdAt | date:'dd/MM/yyyy à HH:mm' }}
            · Statut : {{ attempt()!.status === 'expired' ? 'Soumis automatiquement (temps écoulé)' : 'Terminé' }}
          </p>
        </div>
        <div class="header-actions">
          <a routerLink="/examens" class="btn btn-secondary">Retour aux examens</a>
        </div>
      </div>

      @if (attempt()!.result; as r) {
        <div class="score-grid">
          <div class="card score-card main-score">
            <div class="card-body">
              <p class="score-label">Score final</p>
              <p class="score-value" [class.good]="r.finalScore >= 50" [class.bad]="r.finalScore < 0">
                {{ r.finalScore }} <span class="score-max">/ {{ r.maxScore }}</span>
              </p>
              <p class="score-note">Barème : +1 bonne réponse, −1 mauvaise réponse, 0 sans réponse.</p>
            </div>
          </div>
          <div class="card score-card">
            <div class="card-body">
              <p class="score-label">Bonnes réponses</p>
              <p class="score-value small good">{{ r.correctCount }}</p>
            </div>
          </div>
          <div class="card score-card">
            <div class="card-body">
              <p class="score-label">Mauvaises réponses</p>
              <p class="score-value small bad">{{ r.incorrectCount }}</p>
            </div>
          </div>
          <div class="card score-card">
            <div class="card-body">
              <p class="score-label">Sans réponse</p>
              <p class="score-value small">{{ r.unansweredCount }}</p>
            </div>
          </div>
        </div>

        <div class="meta-grid">
          <div class="card">
            <div class="card-body meta-item">
              <p class="meta-label">Taux de bonnes réponses</p>
              <p class="meta-value">{{ r.correctPercentage.toFixed(1) }} %</p>
            </div>
          </div>
          <div class="card">
            <div class="card-body meta-item">
              <p class="meta-label">Temps utilisé</p>
              <p class="meta-value">{{ formatDuration(r.timeUsedSeconds) }}</p>
              <p class="meta-sub">sur {{ formatDuration(r.totalSeconds) }} allouées</p>
            </div>
          </div>
          <div class="card">
            <div class="card-body meta-item">
              <p class="meta-label">Questions répondues</p>
              <p class="meta-value">{{ r.correctCount + r.incorrectCount }} / {{ r.maxScore }}</p>
            </div>
          </div>
        </div>

        <div class="card theme-perf-card">
          <div class="card-body">
            <h2 class="section-title">Performance par thématique</h2>
            <p class="section-subtitle">Les questions associées à plusieurs thématiques sont comptabilisées dans chacune d'elles.</p>

            @if (r.byTheme.length === 0) {
              <p class="muted">Aucune donnée thématique disponible.</p>
            } @else {
              <div class="theme-perf-list">
                @for (t of r.byTheme; track t.themeId) {
                  <div class="theme-perf-row">
                    <div class="theme-perf-head">
                      <p class="theme-perf-name">{{ t.themeTitle }}</p>
                      <p class="theme-perf-score" [class.good]="t.score > 0" [class.bad]="t.score < 0">
                        {{ t.score > 0 ? '+' : '' }}{{ t.score }} / {{ t.total }}
                      </p>
                    </div>
                    <div class="theme-perf-bar">
                      <div class="bar-seg correct" [style.width.%]="percent(t.correct, t.total)"></div>
                      <div class="bar-seg incorrect" [style.width.%]="percent(t.incorrect, t.total)"></div>
                      <div class="bar-seg unanswered" [style.width.%]="percent(t.unanswered, t.total)"></div>
                    </div>
                    <div class="theme-perf-meta">
                      <span class="meta-good">{{ t.correct }} bonne(s)</span>
                      <span class="meta-bad">{{ t.incorrect }} mauvaise(s)</span>
                      <span class="meta-neutral">{{ t.unanswered }} sans réponse</span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <div class="review-section">
          <div class="review-header">
            <h2 class="section-title">Revue des questions</h2>
            <p class="section-subtitle">Consultez chaque question, votre réponse, la bonne réponse et l'explication.</p>
            <div class="review-filters">
              <button type="button" class="filter-chip" [class.active]="filter() === 'all'" (click)="filter.set('all')">Toutes ({{ r.questions.length }})</button>
              <button type="button" class="filter-chip" [class.active]="filter() === 'correct'" (click)="filter.set('correct')">Bonnes ({{ r.correctCount }})</button>
              <button type="button" class="filter-chip" [class.active]="filter() === 'incorrect'" (click)="filter.set('incorrect')">Mauvaises ({{ r.incorrectCount }})</button>
              <button type="button" class="filter-chip" [class.active]="filter() === 'unanswered'" (click)="filter.set('unanswered')">Sans réponse ({{ r.unansweredCount }})</button>
            </div>
          </div>

          <div class="review-list">
            @for (q of filteredQuestions(); track q.questionId; let i = $index) {
              <div class="card review-card" [class.r-correct]="q.isCorrect" [class.r-incorrect]="!q.isCorrect && !q.isUnanswered" [class.r-unanswered]="q.isUnanswered">
                <div class="card-body">
                  <div class="review-top">
                    <div class="review-badges">
                      <span class="badge badge-neutral">Question {{ questionNumber(q.questionId) }}</span>
                      <span class="badge" [class.badge-success]="q.isCorrect" [class.badge-danger]="!q.isCorrect && !q.isUnanswered" [class.badge-warning]="q.isUnanswered">
                        {{ q.isCorrect ? 'Bonne réponse' : (q.isUnanswered ? 'Sans réponse' : 'Mauvaise réponse') }}
                      </span>
                      <span class="badge badge-neutral">{{ difficultyLabel(q.difficulty) }}</span>
                    </div>
                    <span class="review-score" [class.good]="q.score > 0" [class.bad]="q.score < 0">{{ q.score > 0 ? '+1' : q.score }} point</span>
                  </div>

                  <p class="review-theme">{{ themeLabel(q.themeIds) }}</p>
                  <p class="review-question">{{ q.question }}</p>

                  <div class="review-options">
                    @for (opt of q.optionOrder; track opt) {
                      <div class="review-option"
                        [class.is-correct]="opt === q.correctAnswer"
                        [class.is-selected-wrong]="opt === q.selected && q.selected !== q.correctAnswer"
                        [class.is-selected-correct]="opt === q.selected && q.selected === q.correctAnswer">
                        <span class="review-letter">{{ opt }}</span>
                        <span class="review-option-text">{{ q.options[opt] }}</span>
                        <span class="review-marks">
                          @if (opt === q.correctAnswer) { <span class="mark-correct">Bonne réponse</span> }
                          @if (opt === q.selected) { <span class="mark-selected">Votre réponse</span> }
                        </span>
                      </div>
                    }
                  </div>

                  <div class="review-explain">
                    <p><span class="feedback-label">Votre réponse :</span>
                      @if (q.selected) { {{ q.selected }} — {{ q.options[q.selected] }} } @else { <em>Aucune réponse</em> }
                    </p>
                    <p><span class="feedback-label">Bonne réponse :</span> {{ q.correctAnswer }} — {{ q.options[q.correctAnswer] }}</p>
                    <p class="review-explanation"><span class="feedback-label">Explication :</span> {{ q.explanation }}</p>
                    @if (q.source) {
                      <p class="review-source"><span class="feedback-label">Source :</span> {{ q.source }}</p>
                    }
                  </div>
                </div>
              </div>
            } @empty {
              <div class="empty-state">
                <h3>Aucune question dans ce filtre</h3>
                <p>Choisissez un autre filtre pour afficher des questions.</p>
              </div>
            }
          </div>
        </div>
      }
    }
  `,
  styles: [`
    .result-header { display: flex; justify-content: space-between; gap: 20px; align-items: flex-start; flex-wrap: wrap; }
    .header-actions { display: flex; gap: 10px; }
    .score-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) repeat(3, minmax(0, 0.5fr));
      gap: 16px;
      margin-bottom: 16px;
    }
    .score-card .card-body { padding: 22px; }
    .score-label { font-size: 13px; color: var(--muted); margin-bottom: 8px; font-weight: 600; }
    .score-value { font-size: 42px; font-weight: 800; color: var(--text); line-height: 1; margin-bottom: 8px; }
    .score-value.small { font-size: 34px; margin-bottom: 0; }
    .score-value.good { color: var(--success); }
    .score-value.bad { color: var(--danger); }
    .score-max { font-size: 22px; color: var(--muted); font-weight: 700; }
    .score-note { font-size: 13px; color: var(--muted); line-height: 1.7; margin-top: 10px; }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .meta-item .meta-label { font-size: 13px; color: var(--muted); margin-bottom: 6px; font-weight: 600; }
    .meta-item .meta-value { font-size: 24px; font-weight: 700; color: var(--text); }
    .meta-item .meta-sub { font-size: 13px; color: var(--muted); margin-top: 4px; }
    .theme-perf-card { margin-bottom: 28px; }
    .theme-perf-list { display: flex; flex-direction: column; gap: 18px; }
    .theme-perf-row { padding-bottom: 18px; border-bottom: 1px solid var(--border); }
    .theme-perf-row:last-child { padding-bottom: 0; border-bottom: none; }
    .theme-perf-head { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 10px; align-items: flex-start; }
    .theme-perf-name { font-size: 14px; color: var(--text); line-height: 1.6; flex: 1; }
    .theme-perf-score { font-size: 14px; font-weight: 700; color: var(--text); white-space: nowrap; }
    .theme-perf-score.good { color: var(--success); }
    .theme-perf-score.bad { color: var(--danger); }
    .theme-perf-bar {
      height: 10px;
      background: var(--bg-muted);
      border: 1px solid var(--border);
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      width: 100%;
    }
    .bar-seg { height: 100%; }
    .bar-seg.correct { background: #5cb887; }
    .bar-seg.incorrect { background: #e07a7a; }
    .bar-seg.unanswered { background: #d5dedd; }
    :host-context([data-theme='dark']) .bar-seg.unanswered { background: #556564; }
    .theme-perf-meta { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 8px; font-size: 12px; }
    .meta-good { color: var(--success); }
    .meta-bad { color: var(--danger); }
    .meta-neutral { color: var(--muted); }
    .review-header { margin-bottom: 18px; }
    .review-filters { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
    .filter-chip {
      padding: 9px 14px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      color: var(--muted);
      font-size: 13px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
    }
    .filter-chip:hover { background: var(--bg-muted); color: var(--text); }
    .filter-chip.active { background: var(--accent-soft); color: var(--accent); border-color: var(--accent-line); }
    .review-list { display: flex; flex-direction: column; gap: 16px; }
    .review-card.r-correct { border-left: 4px solid #5cb887; }
    .review-card.r-incorrect { border-left: 4px solid #e07a7a; }
    .review-card.r-unanswered { border-left: 4px solid #d4bf72; }
    .review-top { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; margin-bottom: 10px; flex-wrap: wrap; }
    .review-badges { display: flex; gap: 8px; flex-wrap: wrap; }
    .review-score { font-size: 13px; font-weight: 700; color: var(--muted); white-space: nowrap; }
    .review-score.good { color: var(--success); }
    .review-score.bad { color: var(--danger); }
    .review-theme { font-size: 13px; color: var(--muted); margin-bottom: 10px; line-height: 1.6; }
    .review-question { font-size: 17px; line-height: 1.75; color: var(--text); margin-bottom: 18px; font-weight: 500; }
    .review-options { display: flex; flex-direction: column; gap: 8px; margin-bottom: 18px; }
    .review-option {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--bg-muted);
      font-size: 14px;
    }
    .review-option.is-correct { background: var(--success-soft); border-color: var(--success-border); }
    .review-option.is-selected-wrong { background: var(--danger-soft); border-color: var(--danger-border); }
    .review-option.is-selected-correct { background: var(--success-soft); border-color: var(--success-border); }
    .review-letter {
      width: 28px; height: 28px; flex: 0 0 28px; border-radius: 7px; border: 1px solid var(--border);
      background: var(--bg-elevated); display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 12px; color: var(--text-soft);
    }
    .review-option.is-correct .review-letter { color: var(--success); border-color: var(--success-border); }
    .review-option.is-selected-wrong .review-letter { color: var(--danger); border-color: var(--danger-border); }
    .review-option-text { flex: 1; line-height: 1.7; padding-top: 2px; }
    .review-marks { display: flex; gap: 8px; flex-wrap: wrap; margin-left: auto; padding-top: 2px; }
    .mark-correct, .mark-selected { font-size: 11px; font-weight: 700; white-space: nowrap; }
    .mark-correct { color: var(--success); }
    .mark-selected { color: var(--muted); }
    .review-option.is-selected-wrong .mark-selected { color: var(--danger); }
    .review-explain {
      padding: 16px 18px;
      background: var(--bg-muted);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 14px;
      line-height: 1.75;
      color: var(--text-soft);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .feedback-label { font-weight: 700; color: var(--text); }
    .review-explanation, .review-source { margin: 0; }
    @media (max-width: 1000px) {
      .score-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .meta-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .score-grid { grid-template-columns: 1fr; }
      .review-top { flex-direction: column; }
      .review-marks { margin-left: 0; width: 100%; }
    }
  `]
})
export class ExamResultComponent implements OnInit {
  attempt = signal<ExamAttempt | null>(null);
  filter = signal<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  private questionIndexMap = new Map<string, number>();

  constructor(
    private route: ActivatedRoute,
    private storage: StorageService,
    private examSession: ExamSessionService,
    public bank: QuestionBankService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    let found: ExamAttempt | null = null;

    // Check current in-memory attempt first (just submitted)
    const current = this.examSession.attempt();
    if (id && current && current.id === id) {
      found = current;
    }
    // Then history
    if (!found && id) {
      found = this.storage.getExamFromHistory(id);
    }

    this.attempt.set(found);
    if (found) {
      found.questions.forEach((q, i) => this.questionIndexMap.set(q.id, i + 1));
    }
  }

  filteredQuestions(): QuestionResult[] {
    const r = this.attempt()?.result;
    if (!r) return [];
    switch (this.filter()) {
      case 'correct': return r.questions.filter((q) => q.isCorrect);
      case 'incorrect': return r.questions.filter((q) => !q.isCorrect && !q.isUnanswered);
      case 'unanswered': return r.questions.filter((q) => q.isUnanswered);
      default: return r.questions;
    }
  }

  questionNumber(questionId: string): number {
    return this.questionIndexMap.get(questionId) ?? 0;
  }

  themeLabel(themeIds: string[]): string {
    return themeIds.map((id) => this.bank.getThemeTitle(id)).join(' · ');
  }

  difficultyLabel(d: string): string {
    switch (d) {
      case 'easy': return 'Facile';
      case 'medium': return 'Moyen';
      case 'hard': return 'Difficile';
      default: return d;
    }
  }

  percent(value: number, total: number): number {
    if (total <= 0) return 0;
    return (value / total) * 100;
  }

  formatDuration(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min ${String(sec).padStart(2, '0')} s`;
    return `${m} min ${String(sec).padStart(2, '0')} s`;
  }
}
