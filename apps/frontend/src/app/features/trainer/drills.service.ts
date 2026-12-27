import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../core/clock';
import { LOCAL_STORE } from '../../core/local-store';
import { AlgorithmSet, TrainerCase } from './algorithm-sets';
import { AlgorithmSetId, Drill } from '../../core/drill';
import { CaseProgress, NEW_CASE, progressByCase, targetMs } from './leitner';

export type SetupGenerator = (algorithm: string) => Promise<string>;

const TOP_TURNS = ['', 'U', 'U2', "U'"];

// A setup made of face turns only, found by cubing.js: the inverse of the algorithm would give its moves away.
export const SETUP_GENERATOR = new InjectionToken<SetupGenerator>('SetupGenerator', {
  providedIn: 'root',
  factory: () => async (algorithm: string) => {
    const [{ Alg }, { puzzles }, { experimentalSolve3x3x3IgnoringCenters, setSearchDebug }] =
      await Promise.all([import('cubing/alg'), import('cubing/puzzles'), import('cubing/search')]);
    setSearchDebug({ logPerf: false, prioritizeEsbuildWorkaroundForWorkerInstantiation: true });
    // A random turn of the top, so the case is not always seen from the same side.
    const turn = TOP_TURNS[Math.floor(Math.random() * TOP_TURNS.length)];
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

  readonly progress = computed(() => progressByCase(this.drills(), this.now()));

  async load(): Promise<void> {
    this.drills.set(await (await this.store).all('drills'));
  }

  progressOf(caseId: string): CaseProgress {
    return this.progress().get(caseId) ?? NEW_CASE;
  }

  target(setId: AlgorithmSetId): number | null {
    return targetMs(this.drills(), setId);
  }

  queue(set: AlgorithmSet): TrainerCase[] {
    const due = set.cases
      .filter((each) => this.progressOf(each.id).due)
      .sort((a, b) => this.progressOf(a.id).dueAt! - this.progressOf(b.id).dueAt!);
    const fresh = set.cases.filter((each) => this.progressOf(each.id).state === 'new');

    return [...due, ...fresh];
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

    return progressByCase([...this.drills(), drill], now).get(newDrill.caseId)!;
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
}
