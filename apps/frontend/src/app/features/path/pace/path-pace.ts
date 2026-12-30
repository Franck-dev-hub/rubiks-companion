import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconCheck, IconSchool } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { LanguageService } from '../../../core/i18n/language.service';
import { PUZZLES, Puzzle } from '../../../shared/cubes/events';
import { formatResult } from '../../../shared/solves/solve-time';
import { SolvesService } from '../../../shared/solves/solves.service';
import {
  SOLVING_METHODS,
  SolvingMethod,
  hasMethods,
} from '../../../shared/training/solving-method';
import { SolvingMethodService } from '../../../shared/training/solving-method.service';
import { Icon } from '../../../shared/ui/icon/icon';
import { Select, SelectOption } from '../../../shared/ui/select/select';
import { goalIndex, goalsOf, paceOf, roundTime } from './pace-goals';
import { PaceSolves } from './pace-solves';
import { PaceWork } from './pace-work';

const PUZZLE_KEY = 'path-puzzle';
// One per method: fast in CFOP says nothing of a first try at Roux.
const USUAL_KEY = 'path-usual-times';
// The times a user picks from before their first average.
const USUAL_TIMES = [180, 120, 90, 60, 45, 30, 20, 15].map((seconds) => seconds * 100);
// The steps shown around the current one, until the user asks for them all.
const BEFORE = 2;
const AFTER = 3;

// For who can solve: the road of the times, open at the next one to beat.
@Component({
  selector: 'app-path-pace',
  imports: [AppLinkPipe, Icon, PaceSolves, PaceWork, RouterLink, Select, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './path-pace.html',
  styleUrl: './path-pace.scss',
})
export class PathPace {
  private readonly solves = inject(SolvesService);
  private readonly language = inject(LanguageService);
  private readonly transloco = inject(TranslocoService);

  protected readonly puzzle = signal(storedPuzzle());
  protected readonly hasMethods = computed(() => hasMethods(this.puzzle()));
  protected readonly puzzleOptions = computed(() => this.optionsOf(PUZZLES, 'puzzles'));
  protected readonly methods = SOLVING_METHODS;
  protected readonly methodOptions = computed(() =>
    this.optionsOf(SOLVING_METHODS, 'settings.methods'),
  );
  protected readonly own = inject(SolvingMethodService).method;
  // Only what the page shows: the user's method is set in the settings, or by a session.
  protected readonly method = linkedSignal(() => this.own());
  // Roux, ZZ and Petrus have other steps, and no source times them.
  protected readonly timed = computed(
    () => this.hasMethods() && ['lbl', 'cfop'].includes(this.method() ?? 'cfop'),
  );
  protected readonly checkIcon = IconCheck;
  protected readonly learnIcon = IconSchool;
  protected readonly usualTimes = USUAL_TIMES;
  protected readonly round = roundTime;
  protected readonly format = formatResult;
  private readonly usuals = signal(storedUsuals());
  protected readonly usual = computed(() => this.usuals()[this.method() ?? 'cfop'] ?? null);
  protected readonly whole = signal(false);
  // A session that tries another method keeps out of this average.
  private readonly mine = computed(() => {
    const method = this.method();

    return this.hasMethods() && method !== null
      ? this.solves.live().filter((solve) => this.solves.methodOf(solve) === method)
      : this.solves.live();
  });
  protected readonly pace = computed(() => paceOf(this.mine(), this.puzzle()));
  private readonly goals = computed(() => goalsOf(this.puzzle(), this.method()));
  private readonly index = computed(() =>
    goalIndex(this.goals(), this.pace().reference ?? (this.hasMethods() ? this.usual() : null)),
  );
  protected readonly goal = computed(() => this.goals()[this.index()]);
  protected readonly average = computed(() => formatResult(this.pace().latest));
  protected readonly road = computed(() => {
    const index = this.index();

    return this.goals()
      .map((goal, each) => ({
        ...goal,
        state: each < index ? 'done' : each === index ? 'on' : 'later',
      }))
      .filter((_, each) => this.whole() || (each >= index - BEFORE && each <= index + AFTER));
  });

  constructor() {
    effect(() => localStorage.setItem(PUZZLE_KEY, this.puzzle()));
    effect(() => localStorage.setItem(USUAL_KEY, JSON.stringify(this.usuals())));
  }

  protected pickUsual(time: number): void {
    this.usuals.update((usuals) => ({ ...usuals, [this.method() ?? 'cfop']: time }));
  }

  protected pickPuzzle(puzzle: string): void {
    this.puzzle.set(puzzle as Puzzle);
    this.whole.set(false);
  }

  private optionsOf(values: readonly string[], key: string): SelectOption[] {
    // Read for its change: the names follow the language.
    this.language.language();

    return values.map((value) => ({
      value,
      label: this.transloco.translate(`${key}.${value}`),
    }));
  }

  protected pickMethod(method: string): void {
    this.method.set(method as SolvingMethod);
    this.whole.set(false);
  }
}

function storedPuzzle(): Puzzle {
  const stored = localStorage.getItem(PUZZLE_KEY);

  return PUZZLES.find((puzzle) => puzzle === stored) ?? '333';
}

function storedUsuals(): Partial<Record<SolvingMethod, number>> {
  try {
    const stored = JSON.parse(localStorage.getItem(USUAL_KEY) ?? '{}') as Record<string, number>;

    return Object.fromEntries(
      SOLVING_METHODS.filter((method) => USUAL_TIMES.includes(stored[method])).map((method) => [
        method,
        stored[method],
      ]),
    );
  } catch {
    return {};
  }
}
