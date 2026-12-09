import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent), title: 'Accueil | Préparation OFPPT' },
  { path: 'questionnaire', loadComponent: () => import('./features/quiz/quiz.component').then(m => m.QuizComponent), title: 'Questionnaire | Préparation OFPPT' },
  { path: 'resultats/:id', loadComponent: () => import('./features/quiz/quiz-result.component').then(m => m.QuizResultComponent), title: 'Résultats | Préparation OFPPT' },
  { path: '**', redirectTo: '' }
];
