import { Injectable, effect, inject, signal } from '@angular/core';
import { AlgorithmSet, TrainerCase } from './algorithm-sets';
import { DrillsService } from './drills.service';
import { ProgressFilter, matchesFilter } from './library';

// Null takes every new case.
export type NewCases = number | null;

export const NEW_CASES_CHOICES: readonly NewCases[] = [0, 3, 5, null];
const STORAGE_KEY = 'trainer-new-cases';
const DEFAULT = 3;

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

  queue(set: AlgorithmSet, filter: ProgressFilter = 'all'): TrainerCase[] {
    const { due, fresh, free } = this.plan(set, filter);

    return [...due, ...fresh, ...shuffle(free)];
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
