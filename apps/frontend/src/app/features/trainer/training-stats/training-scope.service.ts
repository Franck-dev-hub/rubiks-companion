import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { ALGORITHM_SETS, AlgorithmSet } from '../../../shared/training/algorithm-sets';
import { DrillsService } from '../../../shared/training/drills.service';
import { homeSet } from '../library';

// The set the training stats show, shared by their filters and their charts.
@Injectable({ providedIn: 'root' })
export class TrainingScope {
  private readonly service = inject(DrillsService);

  readonly timed = this.service.live;

  // The sets with a time to show: a case counts in every set that holds it, as in the trainer.
  readonly sets = computed(() => {
    const drilled = new Set(
      this.timed()
        .filter(({ failed }) => !failed)
        .map(({ caseId }) => caseId),
    );

    return ALGORITHM_SETS.filter((set) => set.cases.some(({ id }) => drilled.has(id)));
  });
  // The set last trained, until another one is chosen.
  readonly set = linkedSignal<AlgorithmSet | null>(() => {
    const last = this.timed()
      .filter(({ failed }) => !failed)
      .reduce<{ caseId: string; setId: string; createdAt: number } | null>(
        (latest, drill) => (latest && latest.createdAt >= drill.createdAt ? latest : drill),
        null,
      );
    if (last === null) {
      return null;
    }

    return this.sets().find(({ id }) => id === last.setId) ?? homeSet(last.caseId) ?? null;
  });
  readonly dates = computed(() => {
    const dates = this.timed().map(({ createdAt }) => createdAt);

    return dates.length === 0
      ? { oldest: null, newest: null }
      : {
          oldest: dates.reduce((a, b) => Math.min(a, b)),
          newest: dates.reduce((a, b) => Math.max(a, b)),
        };
  });

  load(): Promise<unknown> {
    return this.service.load();
  }
}
