import {
  Component,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SettingsSheet } from '../settings/settings-sheet';
import { Penalty, Solve, SolveScramble } from '../solves/solve';
import { formatCentiseconds, formatResult, resultOf } from '../solves/solve-time';
import { CubesService } from '../cubes/cubes.service';
import { SolvesService } from '../solves/solves.service';
import { InspectionView, inspectionView } from './inspection-view';
import { ScrambleService } from './scramble.service';
import { TimerSettingsService } from './timer-settings.service';
import { INITIAL_TIMER_STATE, TimerEvent, TimerState, isArmed, transition } from './timer-machine';

@Component({
  selector: 'app-timer-page',
  imports: [TranslocoPipe, SettingsSheet],
  templateUrl: './timer-page.html',
  styleUrl: './timer-page.scss',
  host: {
    '(document:keydown)': 'onKeyDown($event)',
    '(document:keyup)': 'onKeyUp($event)',
    // A hold interrupted by the system (app switch, notification shade) must not arm a later tap.
    '(window:blur)': 'cancel()',
  },
})
export class TimerPage implements OnDestroy {
  protected readonly solves = inject(SolvesService);
  private readonly cubes = inject(CubesService);
  protected readonly settings = inject(TimerSettingsService);
  private readonly scrambles = inject(ScrambleService);

  protected readonly state = signal<TimerState>(INITIAL_TIMER_STATE);
  protected readonly scramble = signal<string | null>(null);
  protected readonly scrambleFailed = signal(false);
  protected readonly typedScramble = signal('');
  private readonly now = signal(0);
  private frame: number | null = null;
  private readonly settingsSheet = viewChild.required(SettingsSheet);

  protected readonly formatResult = formatResult;
  protected readonly phase = computed(() => this.state().phase);
  protected readonly armed = computed(() => isArmed(this.state(), this.now()));
  protected readonly focused = computed(() =>
    ['inspecting', 'holding', 'running'].includes(this.phase()),
  );
  protected readonly display = computed(() => this.displayOf(this.state(), this.now()));
  protected readonly inspection = computed<InspectionView | null>(() => {
    const state = this.state();

    return state.phase === 'inspecting'
      ? inspectionView(this.now() - state.inspectionStart, this.settings.countdown())
      : null;
  });
  protected readonly recentSolves = computed(() => this.solves.solves().slice(0, 5));
  // Penalties apply to the solve just made, once the timer is at rest.
  protected readonly lastSolve = computed(() =>
    this.phase() === 'stopped' ? (this.solves.solves()[0] ?? null) : null,
  );

  constructor() {
    void this.solves.load();

    // A first scramble once the session is known, a new one each time its event or the mode changes.
    effect(() => {
      if (this.cubes.event() !== null && this.settings.scrambles() === 'generated') {
        untracked(() => void this.nextScramble());
      }
    });
  }

  ngOnDestroy(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (this.settingsSheet().isOpen() || isTyping(event)) {
      return;
    }

    if (event.key === 'Escape') {
      this.cancel();

      return;
    }

    // While running any key stops, otherwise only the space bar drives the timer.
    if (this.phase() !== 'running' && event.code !== 'Space') {
      return;
    }

    // Without it, the page scrolls and a focused button is clicked on release.
    event.preventDefault();
    if (!event.repeat) {
      this.press(event.timeStamp);
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (this.settingsSheet().isOpen() || isTyping(event)) {
      return;
    }

    if (event.code === 'Space') {
      event.preventDefault();
      this.dispatch({ type: 'release', at: event.timeStamp });

      return;
    }

    // Any key can stop the timer, so its release must end the stop too.
    if (this.phase() === 'stopped') {
      this.dispatch({ type: 'release', at: event.timeStamp });
    }
  }

  // Pointer down, not up: the time must stop when the hand leaves the cube.
  protected onPointerDown(event: PointerEvent): void {
    (event.target as Element).setPointerCapture?.(event.pointerId);
    this.press(event.timeStamp);
  }

  protected onPointerUp(event: PointerEvent): void {
    this.dispatch({ type: 'release', at: event.timeStamp });
  }

  protected cancel(): void {
    this.dispatch({ type: 'cancel' });
  }

  protected retryScramble(): void {
    void this.nextScramble();
  }

  protected openSettings(): void {
    this.cancel();
    this.settingsSheet().open();
  }

  protected onTypedScramble(event: Event): void {
    this.typedScramble.set((event.target as HTMLTextAreaElement).value);
  }

  protected togglePenalty(solve: Solve, penalty: Exclude<Penalty, 'none'>): void {
    void this.solves.setPenalty(solve.id, solve.penalty === penalty ? 'none' : penalty);
  }

  protected removeSolve(solve: Solve): void {
    void this.solves.remove(solve.id);
  }

  protected solveLabel(solve: Solve): string {
    const result = resultOf(solve.timeMs, solve.penalty);

    if (result === 'DNF') {
      return 'DNF';
    }

    return formatCentiseconds(result) + (solve.penalty === '+2' ? '+' : '');
  }

  // A solve needs its session to be recorded in, and a generated scramble shown to be recorded with.
  private press(at: number): void {
    const waiting =
      this.cubes.session() === null ||
      (this.settings.scrambles() === 'generated' && this.scramble() === null);
    if (waiting && this.phase() !== 'running') {
      return;
    }

    this.dispatch({ type: 'press', at });
  }

  private dispatch(event: TimerEvent): void {
    const { state, finished } = transition(this.state(), event, this.settings.inspection());
    this.state.set(state);
    this.now.set(performance.now());

    if (finished !== null) {
      // Read before nextScramble and the reset below clear it.
      const scramble = this.scrambleOfSolve();
      void this.nextScramble();
      this.typedScramble.set('');
      void this.solves.add({ scramble, ...finished, source: 'manual' });
    }

    this.tick();
  }

  private scrambleOfSolve(): SolveScramble | null {
    switch (this.settings.scrambles()) {
      case 'generated': {
        const moves = this.scramble();

        return moves === null ? null : { moves, source: 'generated' };
      }
      case 'typed': {
        const moves = this.typedScramble().trim();

        return moves === '' ? null : { moves, source: 'typed' };
      }
      case 'none':
        return null;
    }
  }

  private async nextScramble(): Promise<void> {
    this.scramble.set(null);
    this.scrambleFailed.set(false);
    if (this.settings.scrambles() !== 'generated') {
      return;
    }

    try {
      const event = this.cubes.event();
      if (event !== null) {
        this.scramble.set(await this.scrambles.next(event.id));
      }
    } catch {
      this.scrambleFailed.set(true);
    }
  }

  // Redraws on each frame only while the display moves.
  private tick(): void {
    if (this.frame !== null || !['inspecting', 'holding', 'running'].includes(this.phase())) {
      return;
    }

    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.now.set(performance.now());
      this.tick();
    });
  }

  private displayOf(state: TimerState, now: number): string {
    switch (state.phase) {
      case 'idle':
      case 'holding':
        return formatCentiseconds(0);
      case 'inspecting': {
        const view = inspectionView(now - state.inspectionStart, this.settings.countdown());
        if (view.stage === 'dnf') {
          return 'DNF';
        }
        if (view.stage === 'plus-two') {
          return '+2';
        }

        return view.secondsLeft === null ? '' : String(view.secondsLeft);
      }
      case 'running':
        return formatCentiseconds(Math.floor(Math.max(0, now - state.startedAt) / 10));
      case 'stopped': {
        // Once stored, the solve may have got a penalty since the stop.
        const latest = this.solves.solves()[0];
        if (latest?.timeMs === state.timeMs) {
          return this.solveLabel(latest);
        }

        return (
          formatResult(resultOf(state.timeMs, state.penalty)) + (state.penalty === '+2' ? '+' : '')
        );
      }
    }
  }
}

// Keys typed in a text field are text, not timer commands.
function isTyping(event: KeyboardEvent): boolean {
  return event.target instanceof Element && event.target.closest('textarea, input') !== null;
}
