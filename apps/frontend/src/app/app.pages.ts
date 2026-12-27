import { Type } from '@angular/core';
import { LucideChartLine, LucideGrid2x2Check, LucideIcon, LucideTimer } from '@lucide/angular';

export interface AppPage {
  /** The path under /:lang/. The key names its label. */
  readonly path: string;
  readonly key: 'timer' | 'trainer' | 'stats';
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
    path: 'trainer',
    key: 'trainer',
    icon: LucideGrid2x2Check,
    load: () => import('./features/trainer/trainer-page').then((page) => page.TrainerPage),
  },
  {
    path: 'stats',
    key: 'stats',
    icon: LucideChartLine,
    load: () => import('./features/stats/stats-page').then((page) => page.StatsPage),
  },
];
