import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
    title: 'Accueil | Préparation Examen OFPPT'
  },
  {
    path: 'entrainement',
    loadComponent: () => import('./features/practice/practice.component').then((m) => m.PracticeComponent),
    title: 'Entraînement | Préparation Examen OFPPT'
  },
  {
    path: 'examens',
    loadComponent: () => import('./features/exams/exams.component').then((m) => m.ExamsComponent),
    title: 'Examens | Préparation Examen OFPPT'
  },
  {
    path: 'examens/session',
    loadComponent: () => import('./features/exams/exam-session.component').then((m) => m.ExamSessionComponent),
    title: 'Session d\'examen | Préparation Examen OFPPT'
  },
  {
    path: 'examens/resultats/:id',
    loadComponent: () => import('./features/exams/exam-result.component').then((m) => m.ExamResultComponent),
    title: 'Résultats | Préparation Examen OFPPT'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
