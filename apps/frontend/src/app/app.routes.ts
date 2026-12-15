import { Routes } from '@angular/router';
import { TimerPage } from './features/timer/timer-page';

// The timer loads first, the rest on first visit: cubing.js already weighs on the start.
export const routes: Routes = [
  { path: '', component: TimerPage },
  {
    path: 'trainer',
    loadComponent: () => import('./features/trainer/trainer-page').then((page) => page.TrainerPage),
  },
  {
    path: 'trainer/:set',
    loadComponent: () => import('./features/trainer/set-page').then((page) => page.SetPage),
  },
  {
    path: 'trainer/:set/drill',
    loadComponent: () => import('./features/trainer/drill-page').then((page) => page.DrillPage),
  },
  {
    path: 'stats',
    loadComponent: () => import('./features/stats/stats-page').then((page) => page.StatsPage),
  },
  {
    path: 'solve',
    loadComponent: () => import('./features/cube/solve-page').then((page) => page.SolvePage),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings-page').then((page) => page.SettingsPage),
  },
  { path: '**', redirectTo: '' },
];
