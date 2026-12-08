import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { ExamSessionService } from '../../core/services/exam-session.service';
import { StorageService } from '../../core/services/storage.service';
import { ExamAttempt } from '../../core/models';

@Component({
  selector: 'app-exams',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <div class="page-header">
      <p class="page-kicker">Mode examen</p>
      <h1 class="page-title">Simuler un examen</h1>
      <p class="page-subtitle">
        Lancez une simulation complète de 100 questions avec chronomètre. Les questions et l'ordre des réponses
        sont tirés au hasard à chaque nouvel examen.
      </p>
    </div>

    @if (!bank.loaded()) {
      <div class="card"><div class="card-body"><p class="muted">Chargement de la banque de questions...</p></div></div>
    } @else {
      @if (examSession.isActive()) {
        <div class="alert alert-warning resume-banner">
          <div>
            <span class="alert-title">Examen en cours</span>
            <p>
              Une session d'examen est déjà en cours. Vous pouvez la reprendre. Si vous démarrez un nouvel examen,
              la session en cours sera abandonnée.
            </p>
          </div>
          <div class="resume-actions">
            <a routerLink="/examens/session" class="btn btn-primary btn-sm">Reprendre l'examen</a>
            <button type="button" class="btn btn-danger btn-sm" (click)="confirmDiscard()">Abandonner la session</button>
          </div>
        </div>
      }

      <div class="exam-layout">
        <div class="card quickstart-card">
          <div class="card-body">
            <p class="page-kicker">Démarrage rapide</p>
            <h2 class="quickstart-title">Démarrer un examen</h2>
            <p class="quickstart-desc">
              L'examen comprend <strong>100 questions</strong> à choix multiple (A, B, C, D, E) couvrant les 12 thématiques.
              Barème : <strong>+1</strong> bonne réponse, <strong>−1</strong> mauvaise réponse, <strong>0</strong> sans réponse.
            </p>

            <div class="duration-block">
              <p class="form-label">Durée de l'examen</p>
              <div class="duration-row">
                <div class="duration-field">
                  <label class="duration-label" for="hours">Heures</label>
                  <input id="hours" type="number" class="form-control" min="0" max="8" [(ngModel)]="hours" (ngModelChange)="onDurationChange()" />
                </div>
                <div class="duration-sep" aria-hidden="true">:</div>
                <div class="duration-field">
                  <label class="duration-label" for="minutes">Minutes</label>
                  <input id="minutes" type="number" class="form-control" min="0" max="59" [(ngModel)]="minutes" (ngModelChange)="onDurationChange()" />
                </div>
              </div>
              <p class="form-hint">Durée totale : {{ totalDurationMinutes() }} minute(s). La durée choisie sera mémorisée pour le prochain examen.</p>
              @if (durationError()) {
                <p class="duration-error">{{ durationError() }}</p>
              }
            </div>

            <div class="rules-box">
              <p class="rules-title">Règles de l'examen</p>
              <ul class="rules-list">
                <li>100 questions tirées aléatoirement parmi les questions validées.</li>
                <li>Une seule réponse correcte par question. La réponse <strong>E</strong> signifie « Aucune des réponses ci-dessus n'est correcte ».</li>
                <li>Navigation libre entre les questions. Vous pouvez modifier vos réponses avant de terminer.</li>
                <li>Le chronomètre continue même en cas d'actualisation de la page.</li>
                <li>L'examen est soumis automatiquement lorsque le temps est écoulé.</li>
              </ul>
            </div>

            @if (startError()) {
              <div class="alert alert-danger" style="margin-bottom: 16px;">{{ startError() }}</div>
            }
            @if (startWarning()) {
              <div class="alert alert-warning" style="margin-bottom: 16px;">{{ startWarning() }}</div>
            }

            @if (bank.validatedCount() < 100) {
              <div class="alert alert-warning" style="margin-bottom: 16px;">
                <span class="alert-title">Banque insuffisante pour un examen complet</span>
                <p>
                  Il faut au moins <strong>100 questions validées</strong> pour générer un examen.
                  La banque contient actuellement <strong>{{ bank.validatedCount() }}</strong> question(s) validée(s).
                  Aucun examen ne sera généré tant que la banque est incomplète.
                </p>
              </div>
            }

            <button
              type="button"
              class="btn btn-primary btn-lg quickstart-btn"
              (click)="onQuickStart()"
              [disabled]="bank.validatedCount() < 100 || !!durationError()">
              DÉMARRER UN EXAMEN
            </button>
          </div>
        </div>

        <div class="card info-card">
          <div class="card-body">
            <h2 class="section-title">État de la banque</h2>
            <p class="section-subtitle">Aperçu des questions validées disponibles pour les examens et l'entraînement.</p>

            <div class="bank-stats">
              <div class="bank-stat">
                <span class="bank-stat-label">Questions validées</span>
                <span class="bank-stat-value">{{ bank.validatedCount() }}</span>
              </div>
              <div class="bank-stat">
                <span class="bank-stat-label">Thématiques couvertes</span>
                <span class="bank-stat-value">{{ coveredThemesCount() }} / {{ bank.themes().length }}</span>
              </div>
              <div class="bank-stat">
                <span class="bank-stat-label">Questions par examen</span>
                <span class="bank-stat-value">100</span>
              </div>
            </div>

            <div class="theme-coverage">
              <p class="coverage-title">Répartition par thématique</p>
              <div class="coverage-list">
                @for (t of bank.themes(); track t.id) {
                  <div class="coverage-row">
                    <span class="coverage-name">{{ t.number }}. {{ shortTitle(t.title) }}</span>
                    <span class="coverage-count" [class.zero]="(themeCounts()[t.id] || 0) === 0">{{ themeCounts()[t.id] || 0 }}</span>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="history-section">
        <div class="history-header">
          <div>
            <h2 class="section-title">Historique des examens</h2>
            <p class="section-subtitle" style="margin-bottom: 0;">Vos examens terminés sont enregistrés localement dans ce navigateur.</p>
          </div>
          @if (history().length > 0) {
            <button type="button" class="btn btn-danger btn-sm" (click)="confirmClearHistory()">Effacer l'historique</button>
          }
        </div>

        @if (history().length === 0) {
          <div class="empty-state">
            <div class="empty-state-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>
              </svg>
            </div>
            <h3>Aucun examen terminé</h3>
            <p>Les résultats de vos examens apparaîtront ici après chaque session terminée.</p>
          </div>
        } @else {
          <div class="card">
            <div class="history-table-wrap">
              <table class="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Score</th>
                    <th>Bonnes</th>
                    <th>Mauvaises</th>
                    <th>Sans réponse</th>
                    <th>Durée utilisée</th>
                    <th>Statut</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of history(); track item.id) {
                    <tr>
                      <td data-label="Date">{{ item.submittedAt || item.createdAt | date:'dd/MM/yyyy HH:mm' }}</td>
                      <td data-label="Score" class="score-cell">
                        <span [class.score-good]="(item.result?.finalScore ?? 0) >= 50" [class.score-bad]="(item.result?.finalScore ?? 0) < 0">
                          {{ item.result?.finalScore ?? 0 }} / {{ item.result?.maxScore ?? item.questions.length }}
                        </span>
                      </td>
                      <td data-label="Bonnes">{{ item.result?.correctCount ?? 0 }}</td>
                      <td data-label="Mauvaises">{{ item.result?.incorrectCount ?? 0 }}</td>
                      <td data-label="Sans réponse">{{ item.result?.unansweredCount ?? 0 }}</td>
                      <td data-label="Durée utilisée">{{ formatDuration(item.result?.timeUsedSeconds ?? 0) }}</td>
                      <td data-label="Statut">
                        <span class="badge" [class.badge-success]="item.status === 'submitted'" [class.badge-warning]="item.status === 'expired'">
                          {{ item.status === 'expired' ? 'Temps écoulé' : 'Terminé' }}
                        </span>
                      </td>
                      <td data-label="" class="actions-cell">
                        <a [routerLink]="['/examens/resultats', item.id]" class="btn btn-secondary btn-sm">Voir le détail</a>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
          <p class="history-note">
            L'historique est stocké localement dans votre navigateur (LocalStorage). Il peut être perdu si vous effacez les données du navigateur ou si vous utilisez un autre appareil.
          </p>
        }
      </div>
    }
  `,
  styles: [`
    .resume-banner {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }
    .resume-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .exam-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
      gap: 24px;
      align-items: start;
      margin-bottom: 32px;
    }
    .quickstart-title {
      font-size: 28px;
      margin-bottom: 10px;
    }
    .quickstart-desc {
      color: var(--muted);
      line-height: 1.75;
      margin-bottom: 24px;
      max-width: 700px;
    }
    .duration-block { margin-bottom: 24px; }
    .duration-row {
      display: flex;
      align-items: flex-end;
      gap: 12px;
      max-width: 280px;
    }
    .duration-field { flex: 1; }
    .duration-label {
      display: block;
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .duration-sep {
      font-size: 24px;
      color: var(--muted);
      padding-bottom: 8px;
      font-weight: 600;
    }
    .duration-error {
      margin-top: 8px;
      color: var(--danger);
      font-size: 13px;
    }
    .rules-box {
      background: var(--bg-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 24px;
    }
    .rules-title {
      font-size: 14px;
      font-weight: 700;
      margin-bottom: 10px;
    }
    .rules-list {
      margin: 0;
      padding-left: 18px;
      color: var(--text-soft);
      line-height: 1.75;
      font-size: 14px;
    }
    .rules-list li + li { margin-top: 6px; }
    .quickstart-btn {
      width: 100%;
      padding: 16px 24px;
      font-size: 15px;
      letter-spacing: 0.03em;
    }
    .bank-stats {
      display: flex;
      flex-direction: column;
      gap: 0;
      margin-bottom: 20px;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    .bank-stat {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 16px;
      background: var(--bg-elevated);
    }
    .bank-stat + .bank-stat { border-top: 1px solid var(--border); }
    .bank-stat-label { font-size: 14px; color: var(--muted); }
    .bank-stat-value { font-size: 14px; font-weight: 700; color: var(--text); }
    .coverage-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--text);
      margin-bottom: 12px;
    }
    .coverage-list { display: flex; flex-direction: column; gap: 8px; }
    .coverage-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      font-size: 13px;
      padding: 6px 0;
      border-bottom: 1px dashed var(--border);
    }
    .coverage-row:last-child { border-bottom: none; }
    .coverage-name { color: var(--muted); line-height: 1.5; }
    .coverage-count {
      font-weight: 700;
      color: var(--text);
      min-width: 20px;
      text-align: right;
    }
    .coverage-count.zero { color: var(--danger); }
    .history-section { margin-top: 8px; }
    .history-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }
    .history-table-wrap { overflow-x: auto; }
    .history-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    .history-table th, .history-table td {
      padding: 14px 16px;
      text-align: left;
      border-bottom: 1px solid var(--border);
      vertical-align: middle;
    }
    .history-table th {
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      background: var(--bg-muted);
      white-space: nowrap;
    }
    .history-table tbody tr:hover { background: var(--bg-muted); }
    .history-table tbody tr:last-child td { border-bottom: none; }
    .score-cell { font-weight: 700; }
    .score-good { color: var(--success); }
    .score-bad { color: var(--danger); }
    .actions-cell { text-align: right; white-space: nowrap; }
    .history-note {
      margin-top: 14px;
      font-size: 12px;
      color: var(--muted);
      line-height: 1.7;
    }
    @media (max-width: 1100px) {
      .exam-layout { grid-template-columns: 1fr; }
    }
    @media (max-width: 800px) {
      .resume-banner { flex-direction: column; }
      .history-table thead { display: none; }
      .history-table, .history-table tbody, .history-table tr, .history-table td { display: block; width: 100%; }
      .history-table tr { padding: 14px 16px; border-bottom: 1px solid var(--border); }
      .history-table td {
        padding: 6px 0;
        border: none;
        display: flex;
        justify-content: space-between;
        gap: 16px;
        text-align: right;
      }
      .history-table td::before {
        content: attr(data-label);
        font-weight: 600;
        color: var(--muted);
        text-align: left;
      }
      .history-table td.actions-cell { justify-content: flex-start; padding-top: 10px; }
      .history-table td.actions-cell::before { display: none; }
    }
  `]
})
export class ExamsComponent implements OnInit {
  hours = 2;
  minutes = 0;
  startError = signal<string | null>(null);
  startWarning = signal<string | null>(null);
  history = signal<ExamAttempt[]>([]);

  constructor(
    public bank: QuestionBankService,
    public examSession: ExamSessionService,
    private storage: StorageService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const settings = this.storage.loadSettings();
    this.hours = Math.floor(settings.examDurationMinutes / 60);
    this.minutes = settings.examDurationMinutes % 60;
    this.refreshHistory();
  }

  onDurationChange(): void {
    const total = this.totalDurationMinutes();
    if (total >= 5 && total <= 480) {
      this.storage.updateSettings({ examDurationMinutes: total });
    }
  }

  totalDurationMinutes(): number {
    const h = Number(this.hours) || 0;
    const m = Number(this.minutes) || 0;
    return h * 60 + m;
  }

  durationError(): string | null {
    const total = this.totalDurationMinutes();
    if (total < 5) return 'La durée minimale est de 5 minutes.';
    if (total > 480) return 'La durée maximale est de 8 heures (480 minutes).';
    return null;
  }

  onQuickStart(): void {
    this.startError.set(null);
    this.startWarning.set(null);

    if (this.durationError()) return;

    if (this.examSession.isActive()) {
      const ok = window.confirm(
        "Un examen est déjà en cours. Si vous continuez, la session en cours sera abandonnée et un nouvel examen sera généré. Voulez-vous continuer ?"
      );
      if (!ok) return;
      this.examSession.discardActiveExam();
    }

    const total = this.totalDurationMinutes();
    const result = this.examSession.startNewExam(total);
    if (result.error) {
      this.startError.set(result.error);
      return;
    }
    if (result.warning) {
      this.startWarning.set(result.warning);
      // still navigate to exam
    }
    this.router.navigate(['/examens/session']);
  }

  confirmDiscard(): void {
    const ok = window.confirm("Êtes-vous sûr de vouloir abandonner l'examen en cours ? Cette action est irréversible.");
    if (!ok) return;
    this.examSession.discardActiveExam();
    this.refreshHistory();
  }

  refreshHistory(): void {
    this.history.set(this.storage.loadExamHistory());
  }

  confirmClearHistory(): void {
    const ok = window.confirm(
      "Êtes-vous sûr de vouloir effacer tout l'historique des examens ? Les résultats enregistrés seront supprimés de ce navigateur."
    );
    if (!ok) return;
    this.storage.clearExamHistory();
    this.refreshHistory();
  }

  themeCounts(): Record<string, number> {
    return this.bank.countByTheme();
  }

  coveredThemesCount(): number {
    const counts = this.themeCounts();
    return Object.values(counts).filter((c) => c > 0).length;
  }

  shortTitle(title: string): string {
    // keep it readable but compact
    return title.length > 70 ? title.slice(0, 67).trimEnd() + '...' : title;
  }

  formatDuration(seconds: number): string {
    const s = Math.max(0, Math.floor(seconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
    return `${m} min ${String(sec).padStart(2, '0')} s`;
  }
}
