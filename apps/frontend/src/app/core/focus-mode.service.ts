import { BreakpointObserver } from '@angular/cdk/layout';
import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { TimerSettingsService } from './timer-settings.service';

// Same query as styles/_landscape.scss.
export const PHONE_LANDSCAPE = '(orientation: landscape) and (max-height: 30rem)';

// Below the width where the menu goes to the side.
const PHONE = '(max-width: 55.99rem)';

// The timer keeps a phone's screen for itself: panel at its lowest step, or phone on its side.
@Injectable({ providedIn: 'root' })
export class FocusModeService {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly settings = inject(TimerSettingsService);
  readonly landscape = this.matches(PHONE_LANDSCAPE);
  private readonly phone = this.matches(PHONE);
  readonly lowered = signal(false);
  // The timer page is on screen: a form left open in landscape keeps its menu.
  readonly timing = signal(false);
  // A solve is under way: nothing may take the timer page away.
  readonly busy = signal(false);
  // A lesson is open: a phone gives it the room of the menus.
  readonly lesson = signal(false);
  // The timer, or a drill, keeps a phone on its side for itself, unless its option is off.
  readonly sideways = computed(
    () => this.timing() && this.landscape() && this.settings.landscapeTimer(),
  );
  readonly on = computed(
    () => this.lowered() || this.sideways() || (this.lesson() && this.phone()),
  );

  private matches(query: string): Signal<boolean> {
    return toSignal(this.breakpoints.observe(query).pipe(map((state) => state.matches)), {
      initialValue: false,
    });
  }
}
