import { AlgorithmSetId } from '../../../core/drill';
import { Goal } from './pace-advice';

// The four steps of CFOP, in the order of a solve.
export const STEPS = ['cross', 'f2l', 'oll', 'pll'] as const;
export type Step = (typeof STEPS)[number];

export interface StepTarget {
  readonly step: Step;
  readonly seconds: number;
  // Where to train it at this level.
  readonly set: AlgorithmSetId;
  // The one the advice is about.
  readonly worked: boolean;
}

// What each step takes a balanced solver, in seconds, by average. Source: docs/product/path-advice.md.
const NORMAL: readonly (readonly [average: number, ...steps: number[]])[] = [
  [10, 1.2, 5, 1.65, 2.15],
  [12, 1.5, 6, 1.9, 2.6],
  [15, 2, 7.5, 2.3, 3.2],
  [20, 2.8, 10.2, 3, 4],
  [25, 3.5, 12.7, 3.8, 5],
  [30, 4, 15.5, 4.5, 6],
  [40, 5, 21, 6, 8],
  [50, 6, 28, 7, 9],
  [60, 7, 35, 8, 10],
];

// Empty where the source gives nothing: above a minute and under 10 seconds.
export function stepTargets({ time, set }: Goal): readonly StepTarget[] {
  const average = time / 100;
  const above = NORMAL.findIndex(([each]) => each >= average);
  if (above === -1 || average < NORMAL[0][0]) {
    return [];
  }
  const high = NORMAL[above];
  const low = NORMAL[Math.max(0, above - 1)];
  const part = high === low ? 0 : (average - low[0]) / (high[0] - low[0]);

  return STEPS.map((step, index) => ({
    step,
    seconds: rounded(low[index + 1] + part * (high[index + 1] - low[index + 1]), average),
    set: setOf(step, average),
    worked: set !== null && set.split('-')[0] === step,
  }));
}

// Orders of magnitude: a tenth means nothing on a slow solve.
function rounded(seconds: number, average: number): number {
  const grain = average < 20 ? 10 : 2;

  return Math.round(seconds * grain) / grain;
}

// The full sets once the path has asked for them.
function setOf(step: Step, average: number): AlgorithmSetId {
  if (step === 'oll') {
    return average > 17 ? 'oll-2look' : 'oll';
  }
  if (step === 'pll') {
    return average > 40 ? 'pll-2look' : 'pll';
  }

  return step;
}
