import { Injectable, computed, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../core/clock';
import { LOCAL_STORE } from '../../core/local-store';
import { Session } from '../cubes/cube';
import { CubesService } from '../cubes/cubes.service';
import { SolvingMethod } from '../training/solving-method';
import { SolvingMethodService } from '../training/solving-method.service';
import { Penalty, Solve, SolveMove, SolveScramble, TimingSource } from './solve';
import { Record, averageBests, averageOf, bestSingle, meanOf3, personalBests } from './stats';

export interface NewSolve {
  scramble: SolveScramble | null;
  timeMs: number;
  penalty: Penalty;
  source: TimingSource;
  moves?: SolveMove[] | null;
}

export interface Tally {
  count: number;
  // Hundredths of a second.
  best: number | null;
}

// The solves of the selected session, and their stats.
@Injectable({ providedIn: 'root' })
export class SolvesService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly cubes = inject(CubesService);
  private readonly allSolves = signal<Solve[]>([]);
  private readonly ownMethod = inject(SolvingMethodService).method;
  private loading: Promise<void> | null = null;

  // Every session together, newest first.
  readonly live = computed(() =>
    this.allSolves()
      .filter((solve) => solve.deletedAt === null)
      .sort((a, b) => b.createdAt - a.createdAt),
  );
  readonly solves = computed(() => {
    const sessionId = this.cubes.session()?.id;

    return this.live().filter((solve) => solve.sessionId === sessionId);
  });
  // Live solves per session, for every cube: a move target shows its count.
  readonly counts = computed(() => {
    const counts = new Map<string, number>();
    for (const solve of this.allSolves()) {
      if (solve.deletedAt === null) {
        counts.set(solve.sessionId, (counts.get(solve.sessionId) ?? 0) + 1);
      }
    }

    return counts;
  });
  readonly bests = computed(() => {
    return new Map(
      [...this.counts().keys()].map((id) => [
        id,
        bestSingle(this.live().filter((solve) => solve.sessionId === id)),
      ]),
    );
  });
  readonly best = computed(() => bestSingle(this.solves()));
  readonly personalBests = computed(() => personalBests(this.solves()));
  // Each record a solve set when it was done, the most telling first.
  readonly records = computed(() => {
    const solves = this.solves();
    const kinds: [Record, Set<string>][] = [
      ['pb', this.personalBests()],
      ['ao5', averageBests(5, solves)],
      ['ao12', averageBests(12, solves)],
      ['ao100', averageBests(100, solves)],
    ];
    const records = new Map<string, Record[]>();
    for (const [kind, ids] of kinds) {
      for (const id of ids) {
        records.set(id, [...(records.get(id) ?? []), kind]);
      }
    }

    return records;
  });
  // The record a solve's time is coloured after: the first of its badges, the most telling.
  topRecord(id: string): Record | null {
    return this.records().get(id)?.[0] ?? null;
  }

  // The average the selected event is ranked on: ao5, or mo3 for the long events.
  readonly rankingAverage = computed(() => {
    const average = this.cubes.event()?.average ?? 'ao5';

    return {
      kind: average,
      value: average === 'mo3' ? meanOf3(this.solves()) : averageOf(5, this.solves()),
    };
  });
  readonly averageOf12 = computed(() => averageOf(12, this.solves()));

  // How a solve was done: its session says it first. Null while the user has not said theirs.
  methodOf(solve: Solve): SolvingMethod | null {
    const session = this.cubes.sessions().find(({ id }) => id === solve.sessionId);

    return session?.method ?? this.ownMethod();
  }

  tallyOf(sessions: readonly Session[]): Tally {
    const bests = sessions
      .map((session) => this.bests().get(session.id) ?? null)
      .filter((best) => best !== null);

    return {
      count: sessions.reduce((sum, session) => sum + (this.counts().get(session.id) ?? 0), 0),
      best: bests.length === 0 ? null : Math.min(...bests),
    };
  }

  // One load for every page that asks, so two at once never create the first cube twice.
  load(): Promise<void> {
    return (this.loading ??= this.loadAll().finally(() => (this.loading = null)));
  }

  private async loadAll(): Promise<void> {
    await this.cubes.load();
    this.allSolves.set(await (await this.store).all('solves'));
  }

  // Recorded in the session selected when the solve ends.
  async add(newSolve: NewSolve): Promise<Solve | null> {
    const session = this.cubes.session();
    if (session === null) {
      return null;
    }

    const now = this.now();
    // uuid's v7 uses crypto.getRandomValues: crypto.randomUUID is missing outside a secure context.
    const solve: Solve = {
      id: uuidv7(),
      cubeId: session.cubeId,
      event: session.event,
      sessionId: session.id,
      ...newSolve,
      moves: newSolve.moves ?? null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await this.save(solve);

    return solve;
  }

  // A solve already held, same event, date and time, is skipped: importing a file twice adds nothing.
  async addImported(solves: Solve[]): Promise<number> {
    const held = new Set(
      this.allSolves()
        .filter((solve) => solve.deletedAt === null)
        .map(importKey),
    );
    const fresh = solves.filter((solve) => {
      const key = importKey(solve);
      if (held.has(key)) {
        return false;
      }
      held.add(key);

      return true;
    });

    await (await this.store).putAll('solves', fresh);
    this.allSolves.update((current) => [...current, ...fresh]);

    return fresh.length;
  }

  async setPenalty(id: string, penalty: Penalty): Promise<void> {
    await this.update(id, { penalty });
  }

  async remove(id: string): Promise<void> {
    await this.update(id, { deletedAt: this.now() });
  }

  async restore(id: string): Promise<void> {
    await this.update(id, { deletedAt: null });
  }

  async removeSession(sessionId: string, at: number): Promise<void> {
    await this.removeWhere((solve) => solve.sessionId === sessionId, at);
  }

  async restoreSession(sessionId: string, at: number): Promise<void> {
    await this.restoreWhere((solve) => solve.sessionId === sessionId, at);
  }

  async removeCube(cubeId: string, at: number): Promise<void> {
    await this.removeWhere((solve) => solve.cubeId === cubeId, at);
  }

  async restoreCube(cubeId: string, at: number): Promise<void> {
    await this.restoreWhere((solve) => solve.cubeId === cubeId, at);
  }

  private async removeWhere(match: (solve: Solve) => boolean, at: number): Promise<void> {
    const live = this.allSolves().filter((solve) => match(solve) && solve.deletedAt === null);
    await Promise.all(live.map((solve) => this.update(solve.id, { deletedAt: at })));
  }

  // Only the solves deleted at that time: those deleted before stay deleted.
  private async restoreWhere(match: (solve: Solve) => boolean, at: number): Promise<void> {
    const removed = this.allSolves().filter((solve) => match(solve) && solve.deletedAt === at);
    await Promise.all(removed.map((solve) => this.update(solve.id, { deletedAt: null })));
  }

  // Only to a session of the same cube and event: those two never change on a solve.
  async moveTo(id: string, sessionId: string): Promise<boolean> {
    const solve = this.allSolves().find((candidate) => candidate.id === id);
    const target = this.cubes.sessions().find((session) => session.id === sessionId);
    if (solve === undefined || target?.cubeId !== solve.cubeId || target.event !== solve.event) {
      return false;
    }

    await this.update(id, { sessionId });

    return true;
  }

  private async update(id: string, changes: Partial<Solve>): Promise<void> {
    const current = this.allSolves().find((solve) => solve.id === id);
    if (current === undefined) {
      return;
    }

    await this.save({ ...current, ...changes, updatedAt: this.now() });
  }

  private async save(solve: Solve): Promise<void> {
    await (await this.store).put('solves', solve);
    this.allSolves.update((solves) => [
      ...solves.filter((existing) => existing.id !== solve.id),
      solve,
    ]);
  }
}

function importKey(solve: Solve): string {
  return `${solve.event}/${solve.createdAt}/${solve.timeMs}`;
}
