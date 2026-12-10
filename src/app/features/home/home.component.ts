import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { QuizService } from '../../core/services/quiz.service';
import { StorageService } from '../../core/services/storage.service';
import { QuizAttempt } from '../../core/models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="page-header">
      <p class="page-kicker">OFPPT · Concours de promotion interne (formateurs)</p>
      <h1 class="page-title">Questionnaire expert — Sciences de l'éducation</h1>
      <p class="page-subtitle">
        12 questions de niveau expert. Questionnaire interactif : choisissez vos réponses, validez à la fin,
        puis consultez une correction détaillée.
      </p>
    </div>

    <div class="hero card">
      <div class="card-body hero-body">
        <div>
          <p class="mode-label">Mode questionnaire</p>
          <h2 class="mode-title">Nouveau questionnaire</h2>
          <ul class="rules">
            <li>12 questions par questionnaire, difficulté élevée (niveau expert).</li>
            <li>Choisissez une thématique précise ou toutes les thématiques.</li>
            <li>Questions à choix unique ou multiple, affirmations combinées (I, II, III, IV), vrai/faux, associations.</li>
            <li>Aucune réponse révélée avant la validation finale.</li>
            <li>Après validation : correction détaillée, explication de chaque proposition, pièges, note /12, /20 et %.</li>
            <li>Les lacunes détectées sont prises en compte pour adapter les prochains questionnaires.</li>
          </ul>

          <div class="theme-select">
            <label class="field-label" for="theme">Thématique</label>
            <select id="theme" class="field-select" [value]="selectedThemeId()" (change)="onThemeChange($event)">
              <option value="">Toutes les thématiques (mix)</option>
              @for (t of bank.themes(); track t.id) {
                <option [value]="t.id" [selected]="selectedThemeId() === t.id">{{ t.number }}. {{ t.title }} ({{ countForTheme(t.id) }})</option>
              }
            </select>
            <p class="muted" style="margin-top:8px; font-size:13px;">
              @if (selectedThemeId()) {
                Questions disponibles pour cette thématique : {{ countForTheme(selectedThemeId()) }}.
              } @else {
                Questions validées disponibles : {{ bank.validatedCount() }} (toutes thématiques).
              }
            </p>
          </div>

          @if (startError()) { <div class="alert alert-danger" style="margin-bottom:16px;">{{ startError() }}</div> }
          @if (quiz.isActive()) {
            <div class="alert alert-warning" style="margin-bottom:16px; display:flex; justify-content:space-between; gap:12px; align-items:flex-start; flex-wrap:wrap;">
              <div><span class="alert-title">Un questionnaire est en cours</span><p>Reprenez-le ou abandonnez-le pour en commencer un nouveau.</p></div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <a routerLink="/questionnaire" class="btn btn-primary btn-sm">Reprendre</a>
                <button type="button" class="btn btn-danger btn-sm" (click)="abandon()">Abandonner</button>
              </div>
            </div>
          }
          <button type="button" class="btn btn-primary btn-lg" (click)="start()" [disabled]="!canStart()">
            Démarrer le questionnaire
          </button>
        </div>
      </div>
    </div>

    @if (bank.loaded() && bank.validatedCount() === 0) {
      <div class="alert alert-info" style="margin-top:20px;">
        <span class="alert-title">Banque de questions vide</span>
        <p>Ajoutez un fichier <code>public/data/questions.json</code> (ou <code>question-bank.json</code>) contenant des questions validées au format attendu. L'application est prête.</p>
      </div>
    }

    <div class="history-section">
      <div class="history-header">
        <div>
          <h2 class="section-title">Historique des questionnaires</h2>
          <p class="section-subtitle" style="margin-bottom:0;">Résultats enregistrés localement dans ce navigateur.</p>
        </div>
        @if (history().length > 0) {
          <button type="button" class="btn btn-danger btn-sm" (click)="clearHistory()">Effacer l'historique</button>
        }
      </div>
      @if (history().length === 0) {
        <div class="empty-state"><h3>Aucun questionnaire terminé</h3><p>Vos résultats apparaîtront ici après validation.</p></div>
      } @else {
        <div class="card"><div class="history-table-wrap">
          <table class="history-table">
            <thead><tr><th>Date</th><th>Note /12</th><th>Note /20</th><th>%</th><th>Bonnes</th><th></th></tr></thead>
            <tbody>
              @for (h of history(); track h.id) {
                <tr>
                  <td>{{ h.submittedAt || h.createdAt | date:'dd/MM/yyyy HH:mm' }}</td>
                  <td><strong>{{ h.result?.scoreOn12 ?? 0 }} / 12</strong></td>
                  <td>{{ h.result?.scoreOn20 ?? 0 }} / 20</td>
                  <td>{{ h.result?.percentage ?? 0 }} %</td>
                  <td>{{ h.result?.correctCount ?? 0 }}</td>
                  <td style="text-align:right;"><a [routerLink]="['/resultats', h.id]" class="btn btn-secondary btn-sm">Voir la correction</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div></div>
      }
    </div>
  `,
  styles: [`
    .hero-body { padding: 28px; }
    .mode-label { font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:var(--muted); margin-bottom:6px; }
    .mode-title { font-size:24px; margin-bottom:14px; }
    .rules { margin:0 0 20px; padding-left:18px; color:var(--text-soft); line-height:1.8; }
    .rules li + li { margin-top:6px; }
    .theme-select { margin: 0 0 20px; max-width: 720px; }
    .field-label { display:block; font-size:13px; font-weight:700; color:var(--text); margin-bottom:8px; }
    .field-select { width:100%; padding:12px 14px; border-radius:10px; border:1px solid var(--border-strong); background:var(--bg-elevated); color:var(--text); font:inherit; font-size:14px; }
    .field-select:focus { outline:2px solid var(--accent-soft); border-color:var(--accent); }
    .history-section { margin-top: 28px; }
    .history-header { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; margin-bottom:16px; flex-wrap:wrap; }
    .history-table-wrap { overflow-x:auto; }
    .history-table { width:100%; border-collapse:collapse; font-size:14px; }
    .history-table th,.history-table td { padding:14px 16px; text-align:left; border-bottom:1px solid var(--border); }
    .history-table th { font-size:12px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; background:var(--bg-muted); }
    .history-table tbody tr:last-child td { border-bottom:none; }
  `]
})
export class HomeComponent {
  startError = signal<string | null>(null);
  history = signal<QuizAttempt[]>([]);
  selectedThemeId = signal<string>('');

  constructor(public bank: QuestionBankService, public quiz: QuizService, private storage: StorageService, private router: Router) {
    this.refresh();
  }

  refresh(): void { this.history.set(this.storage.loadQuizHistory()); }

  onThemeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedThemeId.set(value);
    this.startError.set(null);
  }

  countForTheme(themeId: string): number {
    return this.bank.validatedQuestions().filter((q) => q.themeIds.includes(themeId)).length;
  }

  canStart(): boolean {
    if (!this.bank.loaded()) return true;
    if (this.selectedThemeId()) return this.countForTheme(this.selectedThemeId()) > 0;
    return this.bank.validatedCount() >= 12;
  }

  start(): void {
    this.startError.set(null);
    if (this.quiz.isActive()) {
      const ok = window.confirm('Un questionnaire est déjà en cours. L\'abandonner et en commencer un nouveau ?');
      if (!ok) return;
      this.quiz.abandon();
    }
    const res = this.quiz.startNewQuiz(this.selectedThemeId() || undefined);
    if (res.error) { this.startError.set(res.error); return; }
    this.router.navigate(['/questionnaire']);
  }

  abandon(): void {
    if (!window.confirm('Abandonner le questionnaire en cours ?')) return;
    this.quiz.abandon();
    this.refresh();
  }

  clearHistory(): void {
    if (!window.confirm("Effacer tout l'historique des questionnaires ?")) return;
    this.storage.clearQuizHistory();
    this.refresh();
  }
}
