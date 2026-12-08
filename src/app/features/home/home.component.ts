import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { ExamSessionService } from '../../core/services/exam-session.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-header">
      <p class="page-kicker">OFPPT · Promotion interne</p>
      <h1 class="page-title">Préparez votre examen avec méthode</h1>
      <p class="page-subtitle">
        Entraînez-vous par thématique ou lancez une simulation d'examen complète de 100 questions,
        avec la notation officielle (+1 bonne réponse, -1 mauvaise réponse, 0 sans réponse).
      </p>
    </div>

    <div class="mode-grid">
      <div class="card mode-card">
        <div class="card-body">
          <div class="mode-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M4 6h10v12H4z"/><path d="M14 9h3l3 3v6h-6z"/><path d="M8 10h2v4"/>
            </svg>
          </div>
          <p class="mode-label">Mode 1</p>
          <h2 class="mode-title">Entraînement</h2>
          <p class="mode-desc">
            Travaillez à votre rythme. Filtrez par thématique, difficulté ou type de question,
            puis consultez la correction et l'explication après chaque réponse.
          </p>
          <ul class="mode-points">
            <li>Filtres par thématique, difficulté et type</li>
            <li>Correction immédiate avec explication</li>
            <li>Aucun chronomètre imposé</li>
          </ul>
          <a routerLink="/entrainement" class="btn btn-primary">Accéder à l'entraînement</a>
        </div>
      </div>

      <div class="card mode-card">
        <div class="card-body">
          <div class="mode-icon exam" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>
            </svg>
          </div>
          <p class="mode-label">Mode 2</p>
          <h2 class="mode-title">Examens</h2>
          <p class="mode-desc">
            Simulez les conditions réelles : 100 questions, 5 choix (A à E), chronomètre configurable,
            navigation libre et score calculé selon le barème officiel.
          </p>
          <ul class="mode-points">
            <li>100 questions tirées aléatoirement</li>
            <li>Chronomètre et reprise après actualisation</li>
            <li>Résultats détaillés par thématique</li>
          </ul>
          <a routerLink="/examens" class="btn btn-primary">Accéder aux examens</a>
        </div>
      </div>
    </div>

    @if (examSession.isActive()) {
      <div class="alert alert-warning resume-banner">
        <div>
          <span class="alert-title">Un examen est en cours</span>
          <p>Vous avez une session d'examen non terminée. Vous pouvez la reprendre là où vous vous êtes arrêté.</p>
        </div>
        <a routerLink="/examens/session" class="btn btn-secondary btn-sm">Reprendre l'examen</a>
      </div>
    }

    <div class="stats-row">
      <div class="stat-card">
        <p class="stat-value">{{ bank.themes().length }}</p>
        <p class="stat-label">Thématiques</p>
      </div>
      <div class="stat-card">
        <p class="stat-value">{{ bank.validatedCount() }}</p>
        <p class="stat-label">Questions validées disponibles</p>
      </div>
      <div class="stat-card">
        <p class="stat-value">100</p>
        <p class="stat-label">Questions par examen</p>
      </div>
      <div class="stat-card">
        <p class="stat-value">+1 / −1 / 0</p>
        <p class="stat-label">Barème de notation</p>
      </div>
    </div>

    @if (bank.loaded() && bank.validatedCount() === 0) {
      <div class="alert alert-info bank-notice">
        <span class="alert-title">Banque de questions en attente</span>
        <p>
          La banque de questions est actuellement vide. L'application est prête : les fichiers finaux
          <code>public/data/themes.json</code> et <code>public/data/questions.json</code> pourront être ajoutés
          ultérieurement sans modifier le moteur d'examen ni le mode entraînement.
        </p>
      </div>
    }
  `,
  styles: [`
    .mode-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }
    .mode-card .card-body {
      padding: 28px;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }
    .mode-icon {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: var(--accent-soft);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 18px;
    }
    .mode-icon.exam {
      background: #eef2f8;
      color: #3f5f8f;
    }
    :host-context([data-theme='dark']) .mode-icon.exam {
      background: #243042;
      color: #8fb0e8;
    }
    .mode-label {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin-bottom: 6px;
    }
    .mode-title {
      font-size: 24px;
      margin-bottom: 10px;
    }
    .mode-desc {
      color: var(--muted);
      line-height: 1.75;
      margin-bottom: 18px;
      max-width: 520px;
    }
    .mode-points {
      list-style: none;
      padding: 0;
      margin: 0 0 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }
    .mode-points li {
      position: relative;
      padding-left: 18px;
      color: var(--text-soft);
      font-size: 14px;
    }
    .mode-points li::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0.6em;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent);
    }
    .mode-card .btn { margin-top: auto; }
    .resume-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 24px;
    }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .stat-card {
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .stat-value {
      font-size: 24px;
      font-weight: 700;
      color: var(--text);
      margin-bottom: 4px;
      line-height: 1.2;
    }
    .stat-label {
      font-size: 13px;
      color: var(--muted);
      line-height: 1.5;
    }
    .bank-notice code {
      background: rgba(0,0,0,0.04);
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 0.92em;
    }
    :host-context([data-theme='dark']) .bank-notice code {
      background: rgba(255,255,255,0.08);
    }
    @media (max-width: 1000px) {
      .stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 800px) {
      .mode-grid { grid-template-columns: 1fr; }
      .resume-banner { flex-direction: column; align-items: flex-start; }
    }
    @media (max-width: 520px) {
      .stats-row { grid-template-columns: 1fr; }
    }
  `]
})
export class HomeComponent {
  constructor(public bank: QuestionBankService, public examSession: ExamSessionService) {}
}
