import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { DEFAULT_SESSION_ID, Penalty, Solve, TimingSource } from './solve';
import { SolveStore, openSolveStore } from './solve-store';
import { averageOf, bestSingle } from './stats';

export const SOLVE_STORE = new InjectionToken<Promise<SolveStore>>('SolveStore', {
  providedIn: 'root',
  factory: () => openSolveStore(),
});

// Wall clock for createdAt and updatedAt, injectable so tests control it.
export const NOW = new InjectionToken<() => number>('Now', {
  providedIn: 'root',
  factory: () => () => Date.now(),
});

export interface NewSolve {
  scramble: string;
  timeMs: number;
  penalty: Penalty;
  source: TimingSource;
}

@Injectable({ providedIn: 'root' })
export class SolvesService {
  private readonly store = inject(SOLVE_STORE);
  private readonly now = inject(NOW);
  private readonly allSolves = signal<Solve[]>([]);

  readonly solves = computed(() =>
    this.allSolves()
      .filter((solve) => solve.deletedAt === null)
      .sort((a, b) => b.createdAt - a.createdAt),
  );
  readonly best = computed(() => bestSingle(this.solves()));
  readonly averageOf5 = computed(() => averageOf(5, this.solves()));
  readonly averageOf12 = computed(() => averageOf(12, this.solves()));

  async load(): Promise<void> {
    this.allSolves.set(await (await this.store).all());
  }

  async add(newSolve: NewSolve): Promise<Solve> {
    const now = this.now();
    // uuid's v7 uses crypto.getRandomValues: crypto.randomUUID is missing outside a secure context.
    const solve: Solve = {
      id: uuidv7(),
      sessionId: DEFAULT_SESSION_ID,
      moves: null,
      ...newSolve,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await this.save(solve);

    return solve;
  }

  async setPenalty(id: string, penalty: Penalty): Promise<void> {
    await this.update(id, { penalty });
  }

  async remove(id: string): Promise<void> {
    await this.update(id, { deletedAt: this.now() });
  }

  private async update(id: string, changes: Partial<Solve>): Promise<void> {
    const current = this.allSolves().find((solve) => solve.id === id);
    if (current === undefined) {
      return;
    }

    await this.save({ ...current, ...changes, updatedAt: this.now() });
  }

  private async save(solve: Solve): Promise<void> {
    await (await this.store).put(solve);
    this.allSolves.update((solves) => [
      ...solves.filter((existing) => existing.id !== solve.id),
      solve,
    ]);
  }
}
