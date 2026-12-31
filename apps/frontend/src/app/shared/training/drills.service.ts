import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { CaseState, LearningState } from '../../core/case-state';
import { NOW } from '../../core/clock';
import { LOCAL_STORE } from '../../core/local-store';
import { AlgorithmSet, TrainerCase } from './algorithm-sets';
import { AlgorithmSetId, Drill, drillTime } from '../../core/drill';
import { CaseProgress, NEW_CASE, caseAverages, progressByCase, targetMs } from './leitner';

export type SetupGenerator = (
  algorithm: string,
  // False when a turn of the top would change the case.
  anyTop?: boolean,
) => Promise<string>;

const TOP_TURNS = ['', 'U', 'U2', "U'"];

// A setup made of face turns only, found by cubing.js: the inverse of the algorithm would give its moves away.
export const SETUP_GENERATOR = new InjectionToken<SetupGenerator>('SetupGenerator', {
  providedIn: 'root',
  factory:
    () =>
    async (algorithm, anyTop = true) => {
      const [{ Alg }, { puzzles }, { experimentalSolve3x3x3IgnoringCenters, setSearchDebug }] =
        await Promise.all([
          import('cubing/alg'),
          import('cubing/puzzles'),
          import('cubing/search'),
        ]);
      setSearchDebug({ logPerf: false, prioritizeEsbuildWorkaroundForWorkerInstantiation: true });
      // A random turn of the top, so the case is not always seen from the same side.
      const turn = anyTop ? TOP_TURNS[Math.floor(Math.random() * TOP_TURNS.length)] : '';
      const kpuzzle = await puzzles['3x3x3'].kpuzzle();
      const pattern = kpuzzle
        .defaultPattern()
        .applyAlg(`${Alg.fromString(algorithm).invert()} ${turn}`);
      const solution = await experimentalSolve3x3x3IgnoringCenters(pattern);

      return solution.invert().toString().replaceAll("2'", '2');
    },
});

export interface NewDrill {
  caseId: string;
  setId: AlgorithmSetId;
  recognitionMs: number;
  executionMs: number;
  failed: boolean;
}

@Injectable({ providedIn: 'root' })
export class DrillsService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly drills = signal<Drill[]>([]);
  private readonly states = signal<readonly CaseState[]>([]);

  readonly live = computed(() => this.drills().filter((drill) => drill.deletedAt === null));
  readonly progress = computed(() => progressByCase(this.drills(), this.now(), this.states()));

  async load(): Promise<void> {
    const store = await this.store;
    const [drills, states] = await Promise.all([store.all('drills'), store.all('caseStates')]);
    this.drills.set(drills);
    this.states.set(states);
  }

  progressOf(caseId: string): CaseProgress {
    return this.progress().get(caseId) ?? NEW_CASE;
  }

  target(setId: AlgorithmSetId, caseId: string): number | null {
    return targetMs(this.drills(), { setId, caseId });
  }

  // The longest overdue first.
  dueCases(set: AlgorithmSet): TrainerCase[] {
    return set.cases
      .filter((each) => this.progressOf(each.id).due)
      .sort((a, b) => this.progressOf(a.id).dueAt! - this.progressOf(b.id).dueAt!);
  }

  newCases(set: AlgorithmSet): TrainerCase[] {
    return set.cases.filter((each) => this.progressOf(each.id).state === 'new');
  }

  // The last drill of the case that went well.
  lastTimeOf(caseId: string): number | null {
    const timed = this.drills()
      .filter((drill) => drill.deletedAt === null && drill.caseId === caseId && !drill.failed)
      .sort((a, b) => b.createdAt - a.createdAt);

    return timed.length === 0 ? null : drillTime(timed[0]);
  }

  // Null until a drill of the case went well.
  averagesOf(caseId: string): { recognitionMs: number; executionMs: number } | null {
    return caseAverages(this.drills(), caseId);
  }

  // Shown on the result, before the user says whether it was the right case.
  preview(newDrill: NewDrill): CaseProgress {
    const now = this.now();
    const drill: Drill = {
      id: 'preview',
      ...newDrill,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    return progressByCase([...this.drills(), drill], now, this.states()).get(newDrill.caseId)!;
  }

  // Returns how to undo it.
  async setState(caseIds: readonly string[], state: LearningState): Promise<() => Promise<void>> {
    const now = this.now();
    const before = new Map(this.states().map((each) => [each.id, each]));
    const changed = caseIds.map((id) => ({
      id,
      state,
      createdAt: before.get(id)?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
    }));
    await this.putStates(changed);

    return () =>
      this.putStates(changed.map((each) => before.get(each.id) ?? { ...each, deletedAt: now }));
  }

  private async putStates(states: CaseState[]): Promise<void> {
    await (await this.store).putAll('caseStates', states);
    const changed = new Set(states.map((each) => each.id));
    this.states.update((all) => [...all.filter((each) => !changed.has(each.id)), ...states]);
  }

  async add(newDrill: NewDrill): Promise<Drill> {
    const now = this.now();
    const drill: Drill = {
      id: uuidv7(),
      ...newDrill,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await (await this.store).put('drills', drill);
    this.drills.update((drills) => [...drills, drill]);

    return drill;
  }

  // The same drill, so it counts once.
  async markFailed(drill: Drill): Promise<void> {
    const failed = { ...drill, failed: true, updatedAt: this.now() };
    await (await this.store).put('drills', failed);
    this.drills.update((drills) => drills.map((each) => (each.id === drill.id ? failed : each)));
  }
}
