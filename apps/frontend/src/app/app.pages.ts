import { Type } from '@angular/core';
import {
  LucideBox,
  LucideChartLine,
  LucideIcon,
  LucideRoute,
  LucideTarget,
  LucideTimer,
} from '@lucide/angular';

export interface AppPage {
  /** The path under /:lang/. The key names its label. */
  readonly path: string;
  readonly key: 'timer' | 'path' | 'trainer' | 'cubes' | 'stats';
  readonly icon: LucideIcon;
  readonly load: () => Promise<Type<unknown>>;
}

// The tabs of the app. The timer leads: it is the page /:lang/ opens on, see app.ts for phones.
export const APP_PAGES: readonly AppPage[] = [
  {
    path: 'timer',
    key: 'timer',
    icon: LucideTimer,
    load: () => import('./features/timer/timer-page').then((page) => page.TimerPage),
  },
  {
    path: 'path',
    key: 'path',
    icon: LucideRoute,
    load: () => import('./features/path/path-page').then((page) => page.PathPage),
  },
  {
    path: 'trainer',
    key: 'trainer',
    icon: LucideTarget,
    load: () => import('./features/trainer/trainer-page').then((page) => page.TrainerPage),
  },
  {
    path: 'cubes',
    key: 'cubes',
    icon: LucideBox,
    load: () => import('./features/cubes/cubes-page').then((page) => page.CubesPage),
  },
  {
    path: 'stats',
    key: 'stats',
    icon: LucideChartLine,
    load: () => import('./features/stats/stats-page').then((page) => page.StatsPage),
  },
];
