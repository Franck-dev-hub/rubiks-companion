import { Drill } from '../../../core/drill';
import { slowestCases, trainingSteps } from './training-progress';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const NOW = 1_000 * WEEK;
const drill = (
  caseId: string,
  weeksAgo: number,
  recognitionMs: number,
  executionMs: number,
  failed = false,
): Drill => ({
  id: `${caseId}-${weeksAgo}-${recognitionMs}`,
  caseId,
  setId: 'pll',
  recognitionMs,
  executionMs,
  failed,
  createdAt: NOW - weeksAgo * WEEK,
  updatedAt: 0,
  deletedAt: null,
});

describe('training progress', () => {
  it('averages each week over its cases, not over its drills', () => {
    const drills = [
      drill('pll/t', 2.5, 1000, 2000),
      drill('pll/t', 2.5, 2000, 2000),
      drill('pll/y', 2.5, 3500, 4000),
      drill('pll/y', 0, 9000, 9000, true),
      drill('pll/t', 0, 1000, 1500),
    ];

    expect(trainingSteps(drills, NOW)).toEqual([
      { daysAgo: 14, recognitionMs: 2500, executionMs: 3000 },
      { daysAgo: 0, recognitionMs: 1000, executionMs: 1500 },
    ]);
  });

  it('counts in days for a short time, and keeps years to a dozen points', () => {
    const daysAgo = (drills: Drill[]) => trainingSteps(drills, NOW).map((step) => step.daysAgo);
    const years = Array.from({ length: 100 }, (_, week) => drill('pll/t', week, 1000, 1000));

    expect(daysAgo([drill('pll/t', 3 / 7, 1, 1), drill('pll/t', 0, 1, 1)])).toEqual([3, 0]);
    expect(daysAgo(years).length).toBeLessThanOrEqual(13);
    expect(daysAgo([])).toEqual([]);
  });

  it('puts the slowest cases first', () => {
    const drills = [
      drill('pll/t', 0, 1000, 1000),
      drill('pll/y', 0, 2000, 1000),
      drill('pll/v', 0, 9000, 9000, true),
    ];

    expect(slowestCases(drills, 5).map(({ caseId }) => caseId)).toEqual(['pll/y', 'pll/t']);
    expect(slowestCases(drills, 1)).toHaveLength(1);
  });
});
