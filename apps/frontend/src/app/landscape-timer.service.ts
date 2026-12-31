import { Injectable, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { APP_PAGES } from './app.pages';
import { FocusModeService } from './core/focus-mode.service';
import { TimerSettingsService } from './core/timer-settings.service';

const [TIMER, ...OTHERS] = APP_PAGES.map((page) => page.path);

// A phone turned on its side goes to the timer from any tab, and back to that tab once upright.
@Injectable({ providedIn: 'root' })
export class LandscapeTimer {
  private readonly router = inject(Router);
  private readonly focusMode = inject(FocusModeService);
  private readonly settings = inject(TimerSettingsService);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: '' },
  );
  private cameFrom: string | null = null;

  constructor() {
    effect(() => {
      const landscape = this.focusMode.landscape();
      const enabled = this.settings.landscapeTimer();
      const [, language, page, ...rest] = this.url().split(/[/?#]/);
      untracked(() => {
        if (!enabled) {
          // Turned off on the timer: stay there, with its menus.
          this.cameFrom = null;
        } else if (landscape) {
          this.goToTimer(language, rest.length === 0 ? page : '');
        } else {
          this.goBack(page);
        }
      });
    });
  }

  // Only from a tab: a settings form or a drill under way would be lost.
  private goToTimer(language: string, page: string): void {
    if (OTHERS.includes(page) && document.querySelector('dialog[open]') === null) {
      this.cameFrom = this.url();
      void this.router.navigate(['/', language, TIMER], { replaceUrl: true });
    }
  }

  private goBack(page: string): void {
    const from = this.cameFrom;
    this.cameFrom = null;
    if (from !== null && page === TIMER && !this.focusMode.busy()) {
      void this.router.navigateByUrl(from, { replaceUrl: true });
    }
  }
}
