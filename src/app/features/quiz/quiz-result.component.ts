import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { StorageService } from '../../core/services/storage.service';
import { QuizService } from '../../core/services/quiz.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { QuizAttempt, QuestionResult, AnswerOptionId } from '../../core/models';

@Component({
  selector: 'app-quiz-result',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    @if (!attempt()) {
      <div class="page-header">
        <p class="page-kicker">Résultats</p>
        <h1 class="page-title">Résultat introuvable</h1>
      </div>
      <a routerLink="/" class="btn btn-primary">Retour à l'accueil</a>
    } @else {
      <div class="page-header result-header">
        <div>
          <p class="page-kicker">Correction détaillée</p>
          <h1 class="page-title">Résultats du questionnaire</h1>
          <p class="page-subtitle">Soumis le {{ attempt()!.submittedAt | date:'dd/MM/yyyy à HH:mm' }} · Correction complète avec justification de chaque proposition.</p>
        </div>
        <a routerLink="/" class="btn btn-secondary">Retour à l'accueil</a>
      </div>

      @if (attempt()!.result; as r) {
        <div class="score-grid">
          <div class="card score-card main"><div class="card-body">
            <p class="score-label">Note</p>
            <p class="score-value" [class.good]="r.percentage >= 60" [class.bad]="r.percentage < 40">{{ r.scoreOn12 }} <span class="score-max">/ 12</span></p>
          </div></div>
          <div class="card score-card"><div class="card-body"><p class="score-label">Note sur 20</p><p class="score-value small">{{ r.scoreOn20 }} <span class="score-max">/ 20</span></p></div></div>
          <div class="card score-card"><div class="card-body"><p class="score-label">Pourcentage</p><p class="score-value small">{{ r.percentage }} %</p></div></div>
          <div class="card score-card"><div class="card-body"><p class="score-label">Réponses correctes</p><p class="score-value small good">{{ r.correctCount }}</p><p class="muted" style="font-size:12px; margin-top:6px;">{{ r.incorrectCount }} incorrecte(s) · {{ r.unansweredCount }} sans réponse</p></div></div>
        </div>

        <div class="card" style="margin-bottom:20px;">
          <div class="card-body">
            <h2 class="section-title">Lacunes et notions à réviser</h2>
            <p class="section-subtitle">Basé sur vos réponses. Les prochains questionnaires tiendront compte de ces lacunes (priorité aux thèmes faibles).</p>
            @if (r.gaps.length === 0) {
              <div class="alert alert-success">Aucune lacune majeure détectée sur ce questionnaire. Continuez à consolider l'ensemble des 12 thèmes.</div>
            } @else {
              <ul class="gaps-list">
                @for (g of r.gaps; track g) { <li>{{ g }}</li> }
              </ul>
            }
          </div>
        </div>

        <div class="card" style="margin-bottom:24px;">
          <div class="card-body">
            <h2 class="section-title">Performance par thématique</h2>
            <div class="theme-perf-list">
              @for (t of r.byTheme; track t.themeId) {
                <div class="theme-row">
                  <div class="theme-row-head">
                    <span class="theme-name">{{ t.themeTitle }}</span>
                    <span class="theme-score" [class.good]="t.percent >= 60" [class.bad]="t.percent < 60">{{ t.correct }}/{{ t.total }} ({{ t.percent }}%)</span>
                  </div>
                  <div class="progress-bar"><div class="progress-bar-fill" [style.width.%]="t.percent" [style.background]="t.percent < 60 ? 'var(--danger)' : 'var(--accent)'"></div></div>
                </div>
              }
            </div>
          </div>
        </div>

        <div class="review-header">
          <h2 class="section-title">Correction détaillée ({{ r.total }} questions)</h2>
          <p class="section-subtitle">Chaque proposition est expliquée, y compris les propositions correctes. Les pièges sont signalés.</p>
        </div>

        <div class="review-list">
          @for (q of r.questions; track q.questionId; let i = $index) {
            <div class="card review-card" [class.r-correct]="q.isCorrect" [class.r-incorrect]="!q.isCorrect">
              <div class="card-body">
                <div class="review-top">
                  <div class="review-badges">
                    <span class="badge badge-neutral">Question {{ i + 1 }}</span>
                    <span class="badge" [class.badge-success]="q.isCorrect" [class.badge-danger]="!q.isCorrect">{{ q.isCorrect ? 'Correcte' : (q.selected.length === 0 ? 'Sans réponse' : 'Incorrecte') }}</span>
                    <span class="badge badge-neutral">{{ typeLabel(q.type) }}</span>
                  </div>
                </div>
                <p class="review-theme">{{ themeLabel(q.themeIds) }}</p>
                <p class="review-question">{{ q.question }}</p>

                @if (q.affirmations?.length) {
                  <div class="affirmations">
                    @for (a of q.affirmations; track a.label) {
                      <div class="affirmation"><span class="aff-label">{{ a.label }}.</span><span>{{ a.text }}</span></div>
                    }
                  </div>
                }

                <div class="review-options">
                  @for (optId of q.optionOrder; track optId) {
                    <div class="review-option"
                      [class.is-correct]="isCorrectOption(q, optId)"
                      [class.is-selected-wrong]="isSelected(q, optId) && !isCorrectOption(q, optId)"
                      [class.is-selected-correct]="isSelected(q, optId) && isCorrectOption(q, optId)">
                      <span class="review-letter">{{ optId }}</span>
                      <div class="review-option-main">
                        <p class="review-option-text">{{ optionText(q, optId) }}</p>
                        @if (q.optionExplanations?.[optId]) {
                          <p class="prop-expl"><strong>Explication :</strong> {{ q.optionExplanations?.[optId] }}</p>
                        }
                      </div>
                      <div class="review-marks">
                        @if (isCorrectOption(q, optId)) { <span class="mark-correct">Bonne réponse</span> }
                        @if (isSelected(q, optId)) { <span class="mark-selected">Votre choix</span> }
                      </div>
                    </div>
                  }
                </div>

                <div class="review-explain">
                  <p><span class="feedback-label">Votre réponse :</span> {{ formatSelected(q) }}</p>
                  <p><span class="feedback-label">Réponse correcte :</span> {{ formatCorrect(q) }}</p>
                  <p><span class="feedback-label">Justification :</span> {{ q.explanation }}</p>
                  @if (q.trap) { <p><span class="feedback-label">Piège / nuance :</span> {{ q.trap }}</p> }
                  @if (q.source) { <p><span class="feedback-label">Source :</span> {{ q.source }}</p> }
                </div>
              </div>
            </div>
          }
        </div>
      }
    }
  `,
  styles: [`
    .result-header { display:flex; justify-content:space-between; gap:20px; align-items:flex-start; flex-wrap:wrap; }
    .score-grid { display:grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap:16px; margin-bottom:20px; }
    .score-card .card-body { padding:22px; }
    .score-label { font-size:13px; color:var(--muted); margin-bottom:8px; font-weight:600; }
    .score-value { font-size:42px; font-weight:800; color:var(--text); line-height:1; }
    .score-value.small { font-size:32px; }
    .score-value.good { color:var(--success); }
    .score-value.bad { color:var(--danger); }
    .score-max { font-size:20px; color:var(--muted); font-weight:700; }
    .gaps-list { margin:0; padding-left:18px; line-height:1.8; color:var(--text-soft); }
    .theme-perf-list { display:flex; flex-direction:column; gap:14px; }
    .theme-row-head { display:flex; justify-content:space-between; gap:12px; margin-bottom:8px; font-size:14px; }
    .theme-name { color:var(--text); line-height:1.5; }
    .theme-score { font-weight:700; white-space:nowrap; }
    .theme-score.good { color:var(--success); }
    .theme-score.bad { color:var(--danger); }
    .review-list { display:flex; flex-direction:column; gap:16px; }
    .review-card.r-correct { border-left:4px solid #5cb887; }
    .review-card.r-incorrect { border-left:4px solid #e07a7a; }
    .review-top { margin-bottom:10px; }
    .review-badges { display:flex; gap:8px; flex-wrap:wrap; }
    .review-theme { font-size:13px; color:var(--muted); margin-bottom:10px; line-height:1.6; }
    .review-question { font-size:17px; line-height:1.75; color:var(--text); margin-bottom:16px; font-weight:500; white-space:pre-line; }
    .affirmations { margin: 0 0 16px; padding: 16px 18px; background: var(--bg-muted); border: 1px solid var(--border); border-radius: 12px; display:flex; flex-direction:column; gap:10px; }
    .affirmation { display:flex; gap:10px; line-height:1.7; color:var(--text-soft); }
    .aff-label { font-weight:700; color:var(--text); min-width:24px; }
    .review-options { display:flex; flex-direction:column; gap:8px; margin-bottom:16px; }
    .review-option { display:flex; align-items:flex-start; gap:12px; padding:12px 14px; border-radius:10px; border:1px solid var(--border); background:var(--bg-muted); font-size:14px; }
    .review-option.is-correct { background:var(--success-soft); border-color:var(--success-border); }
    .review-option.is-selected-wrong { background:var(--danger-soft); border-color:var(--danger-border); }
    .review-letter { width:28px; height:28px; flex:0 0 28px; border-radius:7px; border:1px solid var(--border); background:var(--bg-elevated); display:inline-flex; align-items:center; justify-content:center; font-weight:700; font-size:12px; color:var(--text-soft); }
    .review-option-main { flex:1; }
    .review-option-text { line-height:1.7; margin:0; }
    .prop-expl { margin:8px 0 0; font-size:13px; color:var(--text-soft); line-height:1.7; }
    .review-marks { display:flex; gap:8px; flex-wrap:wrap; margin-left:auto; }
    .mark-correct,.mark-selected { font-size:11px; font-weight:700; white-space:nowrap; }
    .mark-correct { color:var(--success); }
    .mark-selected { color:var(--muted); }
    .review-explain { padding:16px 18px; background:var(--bg-muted); border:1px solid var(--border); border-radius:10px; font-size:14px; line-height:1.75; color:var(--text-soft); display:flex; flex-direction:column; gap:8px; }
    .feedback-label { font-weight:700; color:var(--text); }
    @media (max-width: 1000px) { .score-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
    @media (max-width: 600px) { .score-grid { grid-template-columns: 1fr; } .review-option { flex-wrap:wrap; } .review-marks { width:100%; margin-left:40px; } }
  `]
})
export class QuizResultComponent implements OnInit {
  attempt = signal<QuizAttempt | null>(null);
  constructor(private route: ActivatedRoute, private storage: StorageService, private quiz: QuizService, public bank: QuestionBankService) {}
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    let found: QuizAttempt | null = null;
    const current = this.quiz.attempt();
    if (id && current && current.id === id) found = current;
    if (!found && id) found = this.storage.getQuizFromHistory(id);
    this.attempt.set(found);
  }
  themeLabel(ids: string[]) { return ids.map(id => this.bank.getThemeTitle(id)).join(' · '); }
  typeLabel(type: string): string {
    switch (type) { case 'single': return 'Choix unique'; case 'multiple': return 'Choix multiple'; case 'truefalse': return 'Vrai / Faux'; case 'association': return 'Association'; case 'affirmations': return 'Affirmations combinées'; default: return type; }
  }
  optionText(q: QuestionResult, optId: AnswerOptionId): string { return q.options.find(o => o.id === optId)?.text ?? ''; }
  isCorrectOption(q: QuestionResult, optId: AnswerOptionId): boolean { return q.correctAnswers.includes(optId); }
  isSelected(q: QuestionResult, optId: AnswerOptionId): boolean { return q.selected.includes(optId); }
  formatSelected(q: QuestionResult): string {
    if (!q.selected.length) return 'Aucune réponse';
    return q.selected.map(id => `${id} — ${this.optionText(q, id)}`).join(' | ');
  }
  formatCorrect(q: QuestionResult): string {
    return q.correctAnswers.map(id => `${id} — ${this.optionText(q, id)}`).join(' | ');
  }
}
