import { Routes } from '@angular/router';
import { APP_PAGES } from './app.pages';
import { signedIn, visitor } from './core/account/account.guards';

// The pages of this app lay themselves out from edge to edge, menus kept.
const flush = { flush: true };

// The screens of this project, under /:lang/: the landing for visitors, then the app behind an account.
export const FEATURE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canMatch: [visitor],
    loadComponent: () => import('./features/landing/landing-page').then((page) => page.LandingPage),
    data: { bare: true },
  },
  ...APP_PAGES.map((page) => ({
    path: page.path,
    pathMatch: 'full' as const,
    canMatch: [signedIn],
    loadComponent: page.load,
    data: flush,
  })),
  {
    path: 'path/beginner',
    canMatch: [signedIn],
    loadComponent: () => import('./features/path/beginner-page').then((page) => page.BeginnerPage),
    data: flush,
  },
  {
    path: 'path/first-cube',
    canMatch: [signedIn],
    loadComponent: () => import('./features/path/first-cube').then((page) => page.FirstCube),
    data: flush,
  },
  {
    path: 'path/where',
    canMatch: [signedIn],
    loadComponent: () => import('./features/path/where-page').then((page) => page.WherePage),
    data: flush,
  },
  {
    path: 'path/lesson/:storyId',
    canMatch: [signedIn],
    loadComponent: () =>
      import('./features/path/lesson/lesson-page').then((page) => page.LessonPage),
    data: flush,
  },
  {
    path: 'trainer/:set',
    canMatch: [signedIn],
    loadComponent: () => import('./features/trainer/set-page').then((page) => page.SetPage),
    data: flush,
  },
  {
    path: 'trainer/:set/case',
    canMatch: [signedIn],
    loadComponent: () => import('./features/trainer/case-page').then((page) => page.CasePage),
    data: flush,
  },
  {
    path: 'trainer/:set/drill',
    canMatch: [signedIn],
    loadComponent: () => import('./features/trainer/drill-page').then((page) => page.DrillPage),
    data: flush,
  },
  {
    path: 'solve',
    canMatch: [signedIn],
    loadComponent: () => import('./features/solve/solve-page').then((page) => page.SolvePage),
    data: flush,
  },
  {
    path: 'settings/import',
    canMatch: [signedIn],
    loadComponent: () =>
      import('./features/settings/import/cstimer-import').then((page) => page.CsTimerImport),
  },
];
