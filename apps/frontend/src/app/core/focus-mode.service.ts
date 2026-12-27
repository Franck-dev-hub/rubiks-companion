import { BreakpointObserver } from '@angular/cdk/layout';
import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

// Same query as styles/_landscape.scss.
export const PHONE_LANDSCAPE = '(orientation: landscape) and (max-height: 30rem)';

// The timer keeps a phone's screen for itself: panel at its lowest step, or phone on its side.
@Injectable({ providedIn: 'root' })
export class FocusModeService {
  readonly landscape = toSignal(
    inject(BreakpointObserver)
      .observe(PHONE_LANDSCAPE)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  readonly lowered = signal(false);
  // The timer page is on screen: a form left open in landscape keeps its menu.
  readonly timing = signal(false);
  // A solve is under way: nothing may take the timer page away.
  readonly busy = signal(false);
  readonly on = computed(() => this.lowered() || (this.timing() && this.landscape()));
}
