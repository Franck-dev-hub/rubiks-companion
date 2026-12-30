import { Drill } from '../../../core/drill';
import { DAY } from '../../../shared/charts/stats-period.service';
import { caseAverages } from '../../../shared/training/leitner';

const MOST_STEPS = 12;

export interface CaseTimes {
  recognitionMs: number;
  executionMs: number;
}

export interface TrainingStep extends CaseTimes {
  // 0 is the day, or the weeks, that end now.
  daysAgo: number;
}

export interface SlowCase extends CaseTimes {
  caseId: string;
  totalMs: number;
}

function average(all: readonly CaseTimes[]): CaseTimes {
  const mean = (pick: (each: CaseTimes) => number): number =>
    all.reduce((sum, each) => sum + pick(each), 0) / all.length;

  return {
    recognitionMs: mean((each) => each.recognitionMs),
    executionMs: mean((each) => each.executionMs),
  };
}

function groupBy<K>(drills: readonly Drill[], keyOf: (drill: Drill) => K): Map<K, Drill[]> {
  const groups = new Map<K, Drill[]>();
  for (const drill of drills) {
    const group = groups.get(keyOf(drill));
    if (group === undefined) {
      groups.set(keyOf(drill), [drill]);
    } else {
      group.push(drill);
    }
  }

  return groups;
}

// Each case weighs the same: a case drilled ten times in a day would hide the others.
function byCase(drills: readonly Drill[]): Map<string, CaseTimes> {
  const cases = groupBy(drills, ({ caseId }) => caseId);

  return new Map([...cases].map(([id, each]) => [id, average(each)]));
}

// Oldest first, a step without a drill left out.
export function trainingSteps(drills: readonly Drill[], now: number): TrainingStep[] {
  const timed = drills.filter(({ failed }) => !failed);
  const oldest = timed.reduce((least, { createdAt }) => Math.min(least, createdAt), now);
  const span = (now - oldest) / DAY;
  // Days for a fortnight, then weeks, then whatever keeps the chart to a dozen points.
  const days = span <= 14 ? 1 : Math.max(7, Math.ceil(span / MOST_STEPS));

  return [
    ...groupBy(timed, ({ createdAt }) => Math.max(0, Math.floor((now - createdAt) / (days * DAY)))),
  ]
    .map(([step, each]) => ({ daysAgo: step * days, ...average([...byCase(each).values()]) }))
    .sort((a, b) => b.daysAgo - a.daysAgo);
}

export function slowestCases(drills: readonly Drill[], count: number): SlowCase[] {
  return [...new Set(drills.map(({ caseId }) => caseId))]
    .flatMap((caseId) => {
      const times = caseAverages(drills, caseId);

      return times === null
        ? []
        : [{ caseId, ...times, totalMs: times.recognitionMs + times.executionMs }];
    })
    .sort((a, b) => b.totalMs - a.totalMs)
    .slice(0, count);
}
