import { Drill } from '../../core/drill';
import { progressByCase, targetMs } from './leitner';

const DAY = 24 * 60 * 60 * 1000;
// A Monday at noon, local time.
const MONDAY = new Date(2026, 11, 14, 12).getTime();

let count = 0;
function drill(caseId: string, at: number, timeMs: number, failed = false): Drill {
  count += 1;

  return {
    id: `drill-${count}`,
    caseId,
    setId: 'pll',
    recognitionMs: timeMs / 2,
    executionMs: timeMs / 2,
    failed,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  };
}

describe('progressByCase', () => {
  it('moves a case up one box per drill, while the set has too few drills for a target', () => {
    const progress = progressByCase(
      [drill('pll/t', MONDAY, 3000), drill('pll/t', MONDAY + 1, 3000)],
      MONDAY,
    );

    expect(progress.get('pll/t')).toMatchObject({ box: 2, state: 'learning', averageMs: 3000 });
  });

  it('brings a case back after its box delay, from the start of the day it was drilled', () => {
    const late = MONDAY + 9 * 60 * 60 * 1000;
    const progress = progressByCase([drill('pll/t', late, 3000)], MONDAY + DAY);

    expect(progress.get('pll/t')).toMatchObject({ box: 1, due: true });
    expect(progressByCase([drill('pll/t', late, 3000)], late).get('pll/t')?.due).toBe(false);
  });

  it('sends a case over the target back to box 1', () => {
    const warmUp = [1, 2, 3].map((index) => drill('pll/y', MONDAY + index, 2000));
    const drills = [
      ...warmUp,
      drill('pll/t', MONDAY + 10, 1500),
      drill('pll/t', MONDAY + 11, 1500),
    ];

    expect(
      progressByCase([...drills, drill('pll/t', MONDAY + 12, 2500)], MONDAY).get('pll/t')?.box,
    ).toBe(1);
    expect(
      progressByCase([...drills, drill('pll/t', MONDAY + 12, 1700)], MONDAY).get('pll/t')?.box,
    ).toBe(3);
  });

  it('sends a failed case back to box 1, and keeps its time out of the averages', () => {
    const drills = [
      drill('pll/t', MONDAY, 2000),
      drill('pll/t', MONDAY + 1, 2000),
      drill('pll/t', MONDAY + 2, 500, true),
    ];

    expect(progressByCase(drills, MONDAY).get('pll/t')).toMatchObject({ box: 1, averageMs: 2000 });
  });

  it('marks a case known from box 3, and keeps it in the top box', () => {
    const drills = [0, 1, 2, 3, 4, 5].map((index) => drill('pll/t', MONDAY + index, 2000));

    expect(progressByCase(drills, MONDAY).get('pll/t')).toMatchObject({ box: 4, state: 'known' });
  });

  it('leaves out deleted drills and cases never drilled', () => {
    const deleted = { ...drill('pll/t', MONDAY, 2000), deletedAt: MONDAY };

    expect(progressByCase([deleted], MONDAY).size).toBe(0);
  });
});

describe('targetMs', () => {
  it('is the mean of the last timed drills of the set, once it has enough', () => {
    const drills = [drill('pll/t', MONDAY, 1000), drill('pll/y', MONDAY + 1, 2000)];

    expect(targetMs(drills, 'pll')).toBeNull();
    expect(targetMs([...drills, drill('pll/h', MONDAY + 2, 3000)], 'pll')).toBe(2000);
  });
});
