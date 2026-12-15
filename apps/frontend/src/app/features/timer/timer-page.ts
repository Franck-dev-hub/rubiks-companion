import {
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';
import { CubeNet } from '../cube/cube-net';
import { isSolved } from '../cube/facelets';
import { ScrambleGuide } from '../cube/scramble-guide';
import { CubeView } from '../cube/cube-view';
import { CubeSheet } from '../cube/cube-sheet';
import { SmartCubeService } from '../cube/smart-cube.service';
import { CubeIcon } from '../cubes/cube-icon';
import { PickerSheet } from '../cubes/picker-sheet';
import { HistorySheet } from '../solves/history-sheet';
import { NumberedSolve, SolveSheet } from '../solves/solve-sheet';
import { UndoDeleteService } from '../solves/undo-delete.service';
import { UndoToast } from '../../core/undo-toast';
import { UndoService } from '../../core/undo.service';
import { Penalty, Solve, SolveScramble } from '../solves/solve';
import { formatCentiseconds, formatResult, formatSolve, resultOf } from '../solves/solve-time';
import { CubesService } from '../cubes/cubes.service';
import { SolvesService } from '../solves/solves.service';
import { InspectionView, inspectionView } from './inspection-view';
import { Layer, movePadOf, onLayer, withMove, withoutLastMove } from './move-pad';
import { SCRAMBLE_CHECKER, ScrambleCheck } from './scramble-check';
import { ScramblePreview } from './scramble-preview';
import { ScrambleService } from './scramble.service';
import { TimerSettingsService } from './timer-settings.service';
import { INITIAL_TIMER_STATE, TimerEvent, TimerState, isArmed, transition } from './timer-machine';
import { RecordBadges } from '../solves/record-badges';

const SOLVES_PAGE = 50;
const PANEL_COLLAPSED_KEY = 'rubiks-companion.solves-panel-collapsed';

@Component({
  selector: 'app-timer-page',
  imports: [
    RecordBadges,
    CubeNet,
    TranslocoPipe,
    RouterLink,
    SolveSheet,
    HistorySheet,
    UndoToast,
    PickerSheet,
    CubeSheet,
    CubeView,
    CubeIcon,
    ScramblePreview,
  ],
  providers: [ScrambleGuide],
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
  protected readonly cubes = inject(CubesService);
  protected readonly settings = inject(TimerSettingsService);
  private readonly scrambles = inject(ScrambleService);
  private readonly checkScramble = inject(SCRAMBLE_CHECKER);

  protected readonly state = signal<TimerState>(INITIAL_TIMER_STATE);
  protected readonly scramble = signal<string | null>(null);
  protected readonly scrambleFailed = signal(false);
  private scrambleRequest = 0;
  protected readonly typedScramble = signal('');
  protected readonly movePad = computed(() => {
    const puzzle = this.cubes.event()?.puzzle;

    return puzzle === undefined ? null : movePadOf(puzzle);
  });
  protected readonly layer = signal<Layer>('outer');
  protected readonly onLayer = onLayer;
  // The check of the text in the field, null while it runs.
  private readonly typedCheck = signal<{ text: string; result: ScrambleCheck | null } | null>(null);
  protected readonly typedState = computed<'empty' | 'checking' | 'valid' | 'invalid'>(() => {
    const check = this.typedCheck();
    if (this.typedScramble().trim() === '' || check === null) {
      return 'empty';
    }
    if (check.result === null) {
      return 'checking';
    }

    return check.result.valid ? 'valid' : 'invalid';
  });
  private readonly now = signal(0);
  private frame: number | null = null;
  private readonly solveSheet = viewChild.required(SolveSheet);
  private readonly historySheet = viewChild.required(HistorySheet);
  private readonly pickerSheet = viewChild.required(PickerSheet);
  private readonly cubeSheet = viewChild.required(CubeSheet);
  private readonly cubeView = viewChild.required(CubeView);
  protected readonly smartCube = inject(SmartCubeService);
  protected readonly guide = inject(ScrambleGuide);
  private readonly previewDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('previewDialog');
  protected readonly previewOpen = signal(false);
  protected readonly shortcuts = [
    { keys: ['Space'], label: 'shortcuts.timer' },
    { keys: ['N'], label: 'shortcuts.newScramble' },
    { keys: ['C'], label: 'shortcuts.picker' },
    { keys: ['↑', '↓'], label: 'shortcuts.session' },
    { keys: ['1', '2', '3'], label: 'shortcuts.penalty' },
    { keys: ['Ctrl', 'Z'], label: 'shortcuts.undo' },
    { keys: ['?'], label: 'shortcuts.help' },
    { keys: ['Esc'], label: 'shortcuts.close' },
  ];
  private readonly shortcutsDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('shortcutsDialog');
  // The scramble shown, drawn on its puzzle. The clock has no net.
  protected readonly previewed = computed(() => {
    const puzzle = this.cubes.event()?.puzzle;
    const scramble = this.scramble();

    return puzzle === undefined || puzzle === 'clock' || scramble === null
      ? null
      : { puzzle, scramble };
  });
  private readonly undo = inject(UndoDeleteService);
  private readonly undoService = inject(UndoService);

  protected readonly formatResult = formatResult;
  protected readonly phase = computed(() => this.state().phase);
  protected readonly armed = computed(() => isArmed(this.state(), this.now()));
  protected readonly holding = computed(() => this.phase() === 'holding' && !this.armed());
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
  protected readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 56rem)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  // A phone shows three solves. The desktop column scrolls through all, drawn a page at a time.
  private readonly pagesShown = signal(1);
  private readonly moreSentinel = viewChild<ElementRef<HTMLElement>>('moreSentinel');
  protected readonly panelCollapsed = signal(localStorage.getItem(PANEL_COLLAPSED_KEY) === 'true');
  protected readonly latestSolves = computed<NumberedSolve[]>(() => {
    const solves = this.solves.solves();

    return solves
      .slice(0, this.wide() ? this.pagesShown() * SOLVES_PAGE : 3)
      .map((solve, index) => ({ solve, number: solves.length - index }));
  });
  protected readonly formatSolve = formatSolve;

  constructor() {
    // Thousands of imported solves would be thousands of rows: the next page comes near the bottom.
    effect((onCleanup) => {
      const sentinel = this.moreSentinel()?.nativeElement;
      if (sentinel === undefined || typeof IntersectionObserver === 'undefined') {
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => entry.isIntersecting && this.pagesShown.update((pages) => pages + 1),
        { rootMargin: '400px' },
      );
      observer.observe(sentinel);
      onCleanup(() => observer.disconnect());
    });
    void this.solves.load();

    // A first scramble once the session is known, a new one each time its event or the mode changes.
    effect(() => {
      if (this.cubes.event() !== null && this.settings.scrambles() === 'generated') {
        untracked(() => void this.nextScramble());
      }
    });

    // A solved cube stops the timer at the moment of its last move.
    const solvedStops = this.smartCube.moves.subscribe(({ hostMs }) => {
      if (
        this.phase() === 'running' &&
        this.settings.stopOnSolved() &&
        isSolved(this.smartCube.facelets())
      ) {
        this.dispatch({ type: 'press', at: hostMs });
        // No key is held: the next press must start a new cycle.
        this.dispatch({ type: 'release', at: hostMs });
      }
    });
    inject(DestroyRef).onDestroy(() => solvedStops.unsubscribe());

    // The connected cube is led to the scramble again whenever its state is taken whole.
    effect(() => {
      const followed =
        this.cubes.event()?.puzzle === '333' && this.settings.scrambles() === 'generated'
          ? this.scramble()
          : null;
      this.smartCube.status();
      this.smartCube.synced();
      untracked(() => this.guide.follow(followed));
    });

    // A typed scramble is checked again against the puzzle of a newly picked session, whose pad may lack wide moves.
    effect(() => {
      if (this.cubes.event() !== null) {
        untracked(() => {
          this.layer.set('outer');
          void this.checkTyped();
        });
      }
    });
  }

  ngOnDestroy(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (this.sheetOpen() || isTyping(event)) {
      return;
    }

    if (event.key === 'Escape') {
      this.cancel();

      return;
    }

    if (['idle', 'stopped'].includes(this.phase()) && !event.repeat && this.shortcut(event)) {
      event.preventDefault();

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
    if (this.sheetOpen() || isTyping(event)) {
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

  protected newScramble(): void {
    void this.nextScramble();
  }

  private sheetOpen(): boolean {
    return (
      this.solveSheet().isOpen() ||
      this.historySheet().isOpen() ||
      this.pickerSheet().isOpen() ||
      this.cubeSheet().isOpen() ||
      this.previewOpen() ||
      this.cubeView().isOpen() ||
      this.shortcutsDialog().nativeElement.hasAttribute('open')
    );
  }

  protected openCubeView(): void {
    this.cancel();
    this.cubeView().open();
  }

  protected openPreview(): void {
    this.cancel();
    this.previewOpen.set(true);
    this.previewDialog().nativeElement.showModal();
  }

  protected openShortcuts(): void {
    this.cancel();
    this.shortcutsDialog().nativeElement.showModal();
  }

  // The keys listed under '?': true when the key was one of them.
  private shortcut(event: KeyboardEvent): boolean {
    const command = event.ctrlKey || event.metaKey;
    if (command && event.code === 'KeyZ') {
      void this.undoService.undo();

      return true;
    }
    if (command || event.altKey) {
      return false;
    }

    const latest = this.solves.solves()[0];
    const penalties: Record<string, Penalty> = { Digit1: 'none', Digit2: '+2', Digit3: 'DNF' };
    if (event.code in penalties) {
      if (latest !== undefined) {
        void this.solves.setPenalty(latest.id, penalties[event.code]);
      }

      return true;
    }

    switch (event.key === '?' ? '?' : event.code) {
      case '?':
        this.openShortcuts();
        return true;
      case 'KeyN':
        if (this.settings.scrambles() === 'generated') {
          this.newScramble();
        }
        return true;
      case 'KeyC':
        this.openPicker();
        return true;
      case 'ArrowUp':
      case 'ArrowDown':
        this.stepSession(event.code === 'ArrowUp' ? -1 : 1);
        return true;
      default:
        return false;
    }
  }

  // The sessions of the cube and event, in the picker's order.
  private stepSession(step: number): void {
    const session = this.cubes.session();
    const event = this.cubes.event();
    if (session === null || event === null) {
      return;
    }
    const sessions = this.cubes.sessionsOf(session.cubeId, event.id);
    const next = sessions[sessions.findIndex((each) => each.id === session.id) + step];
    if (next !== undefined) {
      this.cubes.select(next.id);
    }
  }

  protected openCube(): void {
    this.cancel();
    this.cubeSheet().open();
  }

  protected togglePanel(): void {
    this.panelCollapsed.update((collapsed) => !collapsed);
    localStorage.setItem(PANEL_COLLAPSED_KEY, String(this.panelCollapsed()));
  }

  protected onTypedScramble(event: Event): void {
    this.setTyped((event.target as HTMLTextAreaElement).value);
  }

  protected addMove(move: string): void {
    this.setTyped(withMove(this.typedScramble(), onLayer(move, this.layer())));
  }

  protected removeLastMove(): void {
    this.setTyped(withoutLastMove(this.typedScramble()));
  }

  protected clearTyped(): void {
    this.setTyped('');
  }

  private setTyped(text: string): void {
    this.typedScramble.set(text);
    void this.checkTyped();
  }

  protected togglePenalty(solve: Solve, penalty: Exclude<Penalty, 'none'>): void {
    void this.solves.setPenalty(solve.id, solve.penalty === penalty ? 'none' : penalty);
  }

  protected openSolve(numbered: NumberedSolve): void {
    this.cancel();
    this.solveSheet().open(numbered);
  }

  protected openPicker(): void {
    this.cancel();
    this.pickerSheet().open();
  }

  protected openHistory(): void {
    this.cancel();
    this.historySheet().open();
  }

  protected moveSolves(solves: Solve[]): void {
    this.solveSheet().openMove(solves);
  }

  protected removeSolve(numbered: NumberedSolve): void {
    void this.undo.remove([numbered]);
  }

  // A move from the history ends its selection, as a delete does.
  protected onMoved(): void {
    this.historySheet().endSelection();
  }

  // A solve needs a cube, and a scramble that can be recorded: generated, or typed and valid.
  private press(at: number): void {
    const mode = this.settings.scrambles();
    const waiting =
      this.cubes.cube() === null ||
      (mode === 'generated' && this.scramble() === null) ||
      (mode === 'typed' && ['checking', 'invalid'].includes(this.typedState()));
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
      this.typedCheck.set(null);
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
        const result = this.typedCheck()?.result;

        return result?.valid === true ? { moves: result.moves, source: 'typed' } : null;
      }
      case 'none':
        return null;
    }
  }

  // Only the latest text counts: a slower check of an older text is dropped.
  private async checkTyped(): Promise<void> {
    const text = this.typedScramble().trim();
    const puzzle = this.cubes.event()?.puzzle;
    if (text === '' || puzzle === undefined) {
      this.typedCheck.set(null);

      return;
    }

    this.typedCheck.set({ text, result: null });
    const result = await this.checkScramble(puzzle, text);
    if (this.typedCheck()?.text === text) {
      this.typedCheck.set({ text, result });
    }
  }

  private async nextScramble(): Promise<void> {
    const request = ++this.scrambleRequest;
    this.scramble.set(null);
    this.scrambleFailed.set(false);
    if (this.settings.scrambles() !== 'generated') {
      return;
    }

    try {
      const event = this.cubes.event();
      if (event !== null) {
        const scramble = await this.scrambles.next(event.id);
        // A slow scramble of an event left meanwhile must not replace the new one.
        if (request === this.scrambleRequest) {
          this.scramble.set(scramble);
        }
      }
    } catch {
      if (request === this.scrambleRequest) {
        this.scrambleFailed.set(true);
      }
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
          return formatSolve(latest);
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
