import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { map } from 'rxjs';
import { FocusModeService } from '../../../core/focus-mode.service';
import { UndoToast } from '../../../core/undo-toast';
import { HistoryList } from '../../../shared/solves/history-list';
import { Solve } from '../../../shared/solves/solve';
import { NumberedSolve } from '../../../shared/solves/solve-sheet';
import { formatResult } from '../../../shared/solves/solve-time';
import { SolvesService } from '../../../shared/solves/solves.service';
import { LatestSolves } from '../latest-solves/latest-solves';

const SOLVES_PAGE = 50;
const PANEL_COLLAPSED_KEY = 'rubiks-companion.solves-panel-collapsed';
const STATS_LEVEL_KEY = 'rubiks-companion.stats-level';
const STATS_LEVELS = ['focus', 'folded', 'latest', 'full'] as const;
export type StatsLevel = (typeof STATS_LEVELS)[number];
// Below this, a finger on the grip only taps.
const TAP = 6;
// The dragged panel never gets closer to the top of the screen than this.
const TOP_GAP = 24;
// A step's height until it has been seen: a phone with a few solves.
const STEP_HEIGHTS: Record<StatsLevel, number> = { focus: 44, folded: 200, latest: 310, full: 700 };
// A phone opens on the step it was left on, but never full: that would hide the timer.
function storedLevel(): StatsLevel {
  const stored = localStorage.getItem(STATS_LEVEL_KEY);

  return stored === 'focus' || stored === 'latest' ? stored : 'folded';
}

// The session's averages and solves: a column on a desktop, a drawer pulled up in steps on a phone.
@Component({
  selector: 'app-stats-panel',
  imports: [TranslocoPipe, HistoryList, UndoToast, LatestSolves],
  templateUrl: './stats-panel.html',
  styleUrl: './stats-panel.scss',
})
export class StatsPanel {
  readonly focused = input(false);
  readonly openSolve = output<NumberedSolve>();
  readonly moveSolves = output<Solve[]>();
  readonly levelChange = output<StatsLevel>();

  protected readonly solves = inject(SolvesService);
  protected readonly formatResult = formatResult;
  protected readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 56rem)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  // A phone shows three solves. The desktop column scrolls through all, drawn a page at a time.
  private readonly pagesShown = signal(1);
  private readonly moreSentinel = viewChild<ElementRef<HTMLElement>>('moreSentinel');
  private readonly historyList = viewChild(HistoryList);
  protected readonly panelCollapsed = signal(localStorage.getItem(PANEL_COLLAPSED_KEY) === 'true');
  protected readonly focusMode = inject(FocusModeService);
  private readonly changes = inject(ChangeDetectorRef);
  // A phone's panel unfolds in steps: the latest solve, the latest three, then the whole history.
  protected readonly statsLevel = signal<StatsLevel>(storedLevel());
  // Each step's height as last seen, so a released drag knows where the steps are.
  private readonly stepHeights: Partial<Record<StatsLevel, number>> = {};
  private grip: { from: number; height: number; bottom: number } | null = null;
  // While a finger drags the panel: its height and its gap to the bottom of the window.
  protected readonly drag = signal<{ height: number; bottom: number } | null>(null);
  // The room the panel left in the page when it rose above it, so nothing below jumps.
  protected readonly dragSpace = signal<number | null>(null);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  // A swipe ends on the handle too: its click must not count as a tap.
  private swiped = false;
  protected readonly latestSolves = computed<NumberedSolve[]>(() => {
    const solves = this.solves.solves();

    return solves
      .slice(
        0,
        this.wide() ? this.pagesShown() * SOLVES_PAGE : this.statsLevel() === 'folded' ? 1 : 3,
      )
      .map((solve, index) => ({ solve, number: solves.length - index }));
  });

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

    effect(() => this.focusMode.lowered.set(!this.wide() && this.statsLevel() === 'focus'));

    // Each step's height is noted whenever it shows, for the drags to come.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(([entry]) => {
        if (this.drag() === null && !this.wide()) {
          this.stepHeights[this.statsLevel()] = entry.target.getBoundingClientRect().height;
        }
      });
      observer.observe(this.panel().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => this.focusMode.lowered.set(false));
  }

  // A move from the history ends its selection, as a delete does.
  endSelection(): void {
    this.historyList()?.endSelection();
  }

  protected togglePanel(): void {
    this.panelCollapsed.update((collapsed) => !collapsed);
    localStorage.setItem(PANEL_COLLAPSED_KEY, String(this.panelCollapsed()));
  }

  protected onGripDown(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const box = this.panel().nativeElement.getBoundingClientRect();
    this.grip = { from: event.clientY, height: box.height, bottom: innerHeight - box.bottom };
    this.stepHeights[this.statsLevel()] = box.height;
    this.swiped = false;
  }

  // The panel follows the finger, from a strip above the tab bar up to the top of the screen.
  protected onGripMove(event: PointerEvent): void {
    const grip = this.grip;
    if (grip === null) {
      return;
    }
    if (this.drag() === null && Math.abs(event.clientY - grip.from) < TAP) {
      return;
    }
    if (this.drag() === null) {
      // The panel starts from where the finger is now: the few pixels of the tap zone are not a jump.
      grip.from = event.clientY;
      if (this.statsLevel() !== 'full') {
        this.dragSpace.set(grip.height);
      }
    }
    const shortest = Math.min(this.heightOf('focus'), grip.height);
    const tallest = Math.max(innerHeight - grip.bottom - TOP_GAP, grip.height);
    this.drag.set({
      height: Math.min(Math.max(grip.height - (event.clientY - grip.from), shortest), tallest),
      bottom: grip.bottom,
    });
  }

  protected onGripUp(): void {
    const grip = this.grip;
    const drag = this.drag();
    this.grip = null;
    if (grip === null || drag === null) {
      return;
    }
    this.swiped = true;
    const tallest = Math.max(innerHeight - grip.bottom - TOP_GAP, grip.height);
    const distance = (level: StatsLevel): number =>
      Math.abs(drag.height - (level === 'full' ? tallest : this.heightOf(level)));
    // A released drag settles on the step whose height is nearest to where the finger let go.
    this.setStatsLevel(
      STATS_LEVELS.reduce((nearest, level) =>
        distance(level) < distance(nearest) ? level : nearest,
      ),
    );
  }

  private heightOf(level: StatsLevel): number {
    return this.stepHeights[level] ?? STEP_HEIGHTS[level];
  }

  protected onHandleClick(): void {
    if (this.swiped) {
      this.swiped = false;
    } else {
      this.setStatsLevel(this.statsLevel() === 'folded' ? 'latest' : 'folded');
    }
  }

  protected onHandleKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.stepStats(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.stepStats(-1);
    }
  }

  private stepStats(step: 1 | -1): void {
    const index = STATS_LEVELS.indexOf(this.statsLevel()) + step;
    this.setStatsLevel(STATS_LEVELS[Math.min(Math.max(index, 0), STATS_LEVELS.length - 1)]);
  }

  // The browser morphs the panel from its old box, dragged or not, to its new one, where it can.
  private setStatsLevel(level: StatsLevel): void {
    localStorage.setItem(STATS_LEVEL_KEY, level === 'full' ? 'latest' : level);
    const apply = (): void => {
      this.statsLevel.set(level);
      this.drag.set(null);
      this.dragSpace.set(null);
      this.changes.detectChanges();
      // The page hides its bar in focus mode: the morph must see it in the same frame.
      this.levelChange.emit(level);
    };
    if (
      typeof document.startViewTransition !== 'function' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      apply();
    } else {
      // A newer step skips the running morph: the page still updates, only the motion is lost.
      document.startViewTransition(apply).ready.catch(() => undefined);
    }
  }
}
