import { Injectable, effect, inject, signal } from '@angular/core';
import { ALGORITHM_SETS, AlgorithmSet, TrainerCase } from '../../shared/training/algorithm-sets';
import { DrillsService } from '../../shared/training/drills.service';
import { ProgressFilter, homeSet, matchesFilter } from './library';

// Null takes every new case.
export type NewCases = number | null;

export const NEW_CASES_CHOICES: readonly NewCases[] = [0, 3, 5, null];
const STORAGE_KEY = 'trainer-new-cases';
const DEFAULT = 3;
const MORE_CASES = 5;

export interface SessionItem {
  trainerCase: TrainerCase;
  set: AlgorithmSet;
}

// What a session on a set holds: the cases due first, then a few new ones.
@Injectable({ providedIn: 'root' })
export class TrainingSessionService {
  private readonly drills = inject(DrillsService);

  readonly newCases = signal<NewCases>(stored());

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(this.newCases())));
  }

  // Without new cases, a set never met would leave nothing to do.
  needsNewCases(set: AlgorithmSet, filter: ProgressFilter = 'all'): boolean {
    return filter === 'new' || this.drills.newCases(set).length === set.cases.length;
  }

  newCasesOf(set: AlgorithmSet, filter: ProgressFilter = 'all'): NewCases {
    const chosen = this.newCases();

    return chosen === 0 && this.needsNewCases(set, filter) ? DEFAULT : chosen;
  }

  // What the filter shows is what the session trains.
  plan(
    set: AlgorithmSet,
    filter: ProgressFilter = 'all',
  ): { due: TrainerCase[]; fresh: TrainerCase[]; free: TrainerCase[] } {
    const matching = set.cases.filter((each) =>
      matchesFilter(this.drills.progressOf(each.id), filter),
    );
    if (filter === 'known' || filter === 'learning') {
      return { due: [], fresh: [], free: matching };
    }
    const due = filter === 'new' ? [] : this.drills.dueCases(set);
    const fresh =
      filter === 'due'
        ? []
        : this.drills.newCases(set).slice(0, this.newCasesOf(set, filter) ?? undefined);
    if (due.length + fresh.length > 0 || filter !== 'all') {
      return { due, fresh, free: [] };
    }

    // Nothing due and nothing new: free practice over the cases already met.
    return {
      due,
      fresh,
      free: set.cases.filter((each) => this.drills.progressOf(each.id).state !== 'new'),
    };
  }

  // Without a set, the due cases of all of them.
  queue(set: AlgorithmSet | null, filter: ProgressFilter = 'all'): SessionItem[] {
    if (set === null) {
      return this.everyCase()
        .filter(({ trainerCase }) => this.drills.progressOf(trainerCase.id).due)
        .sort((a, b) => this.dueAt(a) - this.dueAt(b));
    }
    const { due, fresh, free } = this.plan(set, filter);

    return [...due, ...fresh, ...shuffle(free)].map((trainerCase) => ({ trainerCase, set }));
  }

  // The cases an address names, separated by commas.
  named(set: AlgorithmSet | null, ids: string | undefined): SessionItem[] {
    const wanted = new Set(ids?.split(','));

    return (set?.cases ?? [])
      .filter(({ id }) => wanted.has(id))
      .map((trainerCase) => ({ trainerCase, set: set as AlgorithmSet }));
  }

  // To go on after a session: the least known first, the cases already seen in it last.
  more(
    set: AlgorithmSet | null,
    seen: ReadonlySet<string>,
    filter: ProgressFilter = 'all',
  ): SessionItem[] {
    const takesNew = set !== null && this.newCasesOf(set, filter) !== 0;
    const items = set?.cases.map((trainerCase) => ({ trainerCase, set })) ?? this.everyCase();
    const rank = ({ trainerCase }: SessionItem): number => {
      const { due, box } = this.drills.progressOf(trainerCase.id);

      return due ? -1 : box;
    };
    const known = items
      .filter((each) => takesNew || this.drills.progressOf(each.trainerCase.id).state !== 'new')
      .sort((a, b) => rank(a) - rank(b));
    const unseen = known.filter(({ trainerCase }) => !seen.has(trainerCase.id));
    const matching = unseen.filter(({ trainerCase }) =>
      matchesFilter(this.drills.progressOf(trainerCase.id), filter),
    );

    return [matching, unseen, known].find((each) => each.length > 0)?.slice(0, MORE_CASES) ?? [];
  }

  private everyCase(): SessionItem[] {
    const cases = new Map(
      ALGORITHM_SETS.flatMap((set) => set.cases).map((each) => [each.id, each]),
    );

    return [...cases.values()].map((trainerCase) => ({
      trainerCase,
      set: homeSet(trainerCase.id),
    }));
  }

  private dueAt({ trainerCase }: SessionItem): number {
    return this.drills.progressOf(trainerCase.id).dueAt ?? 0;
  }
}

function stored(): NewCases {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? String(DEFAULT)) as NewCases;

    return NEW_CASES_CHOICES.includes(value) ? value : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }

  return shuffled;
}
