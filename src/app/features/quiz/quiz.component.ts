import { Component, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { QuestionBankService } from '../../core/services/question-bank.service';
import { AnswerOptionId, PreparedQuestion } from '../../core/models';

@Component({
  selector: 'app-quiz',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (!quiz.attempt() || quiz.attempt()!.status !== 'in-progress') {
      <div class="page-header">
        <p class="page-kicker">Questionnaire</p>
        <h1 class="page-title">Aucun questionnaire en cours</h1>
        <p class="page-subtitle">Démarrez un nouveau questionnaire depuis l'accueil.</p>
      </div>
      <a routerLink="/" class="btn btn-primary">Retour à l'accueil</a>
    } @else {
      <div class="page-header">
        <p class="page-kicker">Questionnaire expert · {{ quiz.attempt()!.questions.length }} questions</p>
        <h1 class="page-title">Répondez aux {{ quiz.attempt()!.questions.length }} questions</h1>
        <p class="page-subtitle">Sélectionnez vos réponses. Aucune correction n'est affichée avant la validation finale.</p>
      </div>

      <div class="progress-card card">
        <div class="card-body progress-row">
          <div>
            <strong>{{ progress().answered }} / {{ progress().total }}</strong> questions répondues
          </div>
          <div class="progress-bar" style="max-width:320px; flex:1;">
            <div class="progress-bar-fill" [style.width.%]="(progress().answered / progress().total) * 100"></div>
          </div>
        </div>
      </div>

      <div class="questions-list">
        @for (q of quiz.attempt()!.questions; track q.id; let i = $index) {
          <div class="card q-card">
            <div class="card-body">
              <div class="q-top">
                <div class="q-meta">
                  <span class="badge badge-neutral">Question {{ i + 1 }} / {{ quiz.attempt()!.questions.length }}</span>
                  <span class="badge badge-accent">{{ typeLabel(q.type) }}</span>
                  <span class="badge badge-neutral">Expert</span>
                </div>
                <p class="q-theme">{{ themeLabel(q.themeIds) }}</p>
              </div>

              <p class="q-text">{{ q.question }}</p>

              @if (q.affirmations?.length) {
                <div class="affirmations">
                  @for (a of q.affirmations; track a.label) {
                    <div class="affirmation"><span class="aff-label">{{ a.label }}.</span><span>{{ a.text }}</span></div>
                  }
                </div>
              }

              @if (q.type === 'multiple' || q.type === 'affirmations') {
                <p class="hint">Plusieurs réponses possibles. Cliquez pour sélectionner/désélectionner.</p>
              } @else {
                <p class="hint">Une seule réponse possible.</p>
              }

              <div class="options-list">
                @for (optId of q.optionOrder; track optId) {
                  <button type="button" class="option-btn"
                    [class.selected]="isSelected(q.id, optId)"
                    (click)="onSelect(q, optId)">
                    <span class="option-letter">{{ optId }}</span>
                    <span class="option-text">{{ optionText(q, optId) }}</span>
                    @if (q.type === 'multiple' || q.type === 'affirmations') {
                      <span class="option-check">{{ isSelected(q.id, optId) ? '✓' : '' }}</span>
                    }
                  </button>
                }
              </div>
            </div>
          </div>
        }
      </div>

      <div class="submit-bar card">
        <div class="card-body submit-bar-inner">
          <div>
            <p style="font-weight:700; margin-bottom:4px;">Validation finale</p>
            <p class="muted" style="font-size:14px;">
              @if (progress().answered < progress().total) {
                {{ progress().total - progress().answered }} question(s) sans réponse. Vous pouvez tout de même valider.
              } @else {
                Toutes les questions ont une réponse.
              }
            </p>
          </div>
          <button type="button" class="btn btn-primary btn-lg" (click)="submit()">Valider le questionnaire</button>
        </div>
      </div>
    }
  `,
  styles: [`
    .progress-card { margin-bottom: 20px; }
    .progress-row { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
    .questions-list { display:flex; flex-direction:column; gap:18px; }
    .q-top { margin-bottom: 14px; }
    .q-meta { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
    .q-theme { font-size:13px; color:var(--muted); line-height:1.7; }
    .q-text { font-size:18px; line-height:1.75; color:var(--text); margin-bottom:16px; font-weight:500; white-space:pre-line; }
    .affirmations { margin: 0 0 16px; padding: 16px 18px; background: var(--bg-muted); border: 1px solid var(--border); border-radius: 12px; display:flex; flex-direction:column; gap:10px; }
    .affirmation { display:flex; gap:10px; line-height:1.7; color:var(--text-soft); }
    .aff-label { font-weight:700; color:var(--text); min-width:24px; }
    .hint { font-size:13px; color:var(--muted); margin-bottom:12px; }
    .options-list { display:flex; flex-direction:column; gap:10px; }
    .option-btn { display:flex; align-items:flex-start; gap:14px; width:100%; padding:14px 16px; border:1px solid var(--border-strong); border-radius:12px; background:var(--bg-elevated); color:var(--text); text-align:left; cursor:pointer; transition:all 0.18s ease; font-family:inherit; font-size:14px; }
    .option-btn:hover { background: var(--bg-muted); border-color:#9fbab3; }
    .option-btn.selected { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
    .option-letter { width:30px; height:30px; flex:0 0 30px; border-radius:8px; background:var(--bg-muted); border:1px solid var(--border); display:inline-flex; align-items:center; justify-content:center; font-weight:700; font-size:13px; color:var(--text-soft); }
    .option-btn.selected .option-letter { background:#d7ebe6; border-color:#b9d9d2; color:var(--accent); }
    :host-context([data-theme='dark']) .option-btn.selected .option-letter { background:#26423d; }
    .option-text { flex:1; padding-top:3px; line-height:1.7; white-space:pre-line; }
    .option-check { margin-left:auto; font-weight:700; color:var(--accent); min-width:16px; padding-top:4px; }
    .submit-bar { margin-top: 22px; }
    .submit-bar-inner { display:flex; justify-content:space-between; gap:16px; align-items:center; flex-wrap:wrap; }
    @media (max-width: 700px) { .q-text { font-size:17px; } .submit-bar-inner { flex-direction:column; align-items:stretch; } }
  `]
})
export class QuizComponent {
  constructor(public quiz: QuizService, public bank: QuestionBankService, private router: Router) {
    if (!this.quiz.attempt() || this.quiz.attempt()!.status !== 'in-progress') {
      // allow viewing but redirect is handled by template
    }
  }

  progress() { return this.quiz.getProgress(); }

  isSelected(questionId: string, optionId: AnswerOptionId): boolean {
    const a = this.quiz.attempt()?.answers[questionId];
    return !!a && a.selected.includes(optionId);
  }

  onSelect(q: PreparedQuestion, optionId: AnswerOptionId): void {
    if (q.type === 'multiple' || q.type === 'affirmations') this.quiz.toggleMultiAnswer(q.id, optionId);
    else this.quiz.setSingleAnswer(q.id, optionId);
  }

  optionText(q: PreparedQuestion, optId: AnswerOptionId): string {
    return q.options.find(o => o.id === optId)?.text ?? '';
  }

  themeLabel(themeIds: string[]): string { return themeIds.map(id => this.bank.getThemeTitle(id)).join(' · '); }
  typeLabel(type: string): string {
    switch (type) {
      case 'single': return 'Choix unique';
      case 'multiple': return 'Choix multiple';
      case 'truefalse': return 'Vrai / Faux';
      case 'association': return 'Association';
      case 'affirmations': return 'Affirmations combinées';
      default: return type;
    }
  }

  submit(): void {
    const p = this.progress();
    const msg = p.answered < p.total
      ? `Il reste ${p.total - p.answered} question(s) sans réponse. Valider le questionnaire quand même ? (Aucune modification ne sera possible après.)`
      : 'Valider le questionnaire ? Aucune modification ne sera possible après la validation.';
    if (!window.confirm(msg)) return;
    const done = this.quiz.submit();
    if (done) this.router.navigate(['/resultats', done.id]);
  }
}
