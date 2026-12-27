import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { SolvesService } from '../../shared/solves/solves.service';
import { ScrambleState } from './scramble/scramble-state.service';
import { TimerSettingsService } from '../../core/timer-settings.service';
import { INITIAL_TIMER_STATE, TimerEvent, TimerState, isArmed, transition } from './timer-machine';

// The one place the timer's state changes, and where each stop is recorded.
@Injectable()
export class TimerClock implements OnDestroy {
  private readonly settings = inject(TimerSettingsService);
  private readonly solves = inject(SolvesService);
  private readonly scramble = inject(ScrambleState);

  private readonly current = signal<TimerState>(INITIAL_TIMER_STATE);
  readonly state = this.current.asReadonly();
  private readonly time = signal(0);
  readonly now = this.time.asReadonly();
  private frame: number | null = null;

  readonly phase = computed(() => this.state().phase);
  readonly running = computed(() => this.phase() === 'running');
  readonly armed = computed(() => isArmed(this.state(), this.now()));
  readonly holding = computed(() => this.phase() === 'holding' && !this.armed());
  readonly focused = computed(() => ['inspecting', 'holding', 'running'].includes(this.phase()));

  ngOnDestroy(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
    }
  }

  cancel(): void {
    this.dispatch({ type: 'cancel' });
  }

  dispatch(event: TimerEvent): void {
    const { state, finished } = transition(this.state(), event, this.settings.inspection());
    this.current.set(state);
    this.time.set(performance.now());

    if (finished !== null) {
      // Read before startAfresh clears it.
      const scramble = this.scramble.scrambleOfSolve();
      this.scramble.startAfresh();
      void this.solves.add({ scramble, ...finished, source: 'manual' });
    }

    this.tick();
  }

  // Redraws on each frame only while the display moves.
  private tick(): void {
    if (this.frame !== null || !['inspecting', 'holding', 'running'].includes(this.phase())) {
      return;
    }

    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      // Sets the time shown, and ends an inspection the cube started once its 17 seconds are up.
      this.dispatch({ type: 'expire', at: performance.now() });
    });
  }
}
