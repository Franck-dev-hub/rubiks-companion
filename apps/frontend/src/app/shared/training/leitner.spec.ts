import { CaseState } from '../../core/case-state';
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
  it('moves a case up one box per day, while the set has too few drills for a target', () => {
    const progress = progressByCase(
      [drill('pll/t', MONDAY, 3000), drill('pll/t', MONDAY + DAY, 3000)],
      MONDAY + DAY,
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
      drill('pll/t', MONDAY + DAY, 1500),
    ];

    expect(
      progressByCase([...drills, drill('pll/t', MONDAY + 2 * DAY, 2500)], MONDAY).get('pll/t')?.box,
    ).toBe(1);
    expect(
      progressByCase([...drills, drill('pll/t', MONDAY + 2 * DAY, 1700)], MONDAY).get('pll/t')?.box,
    ).toBe(3);
  });

  it('sends a failed case back to box 1, and keeps its time out of the averages', () => {
    const drills = [
      drill('pll/t', MONDAY, 2000),
      drill('pll/t', MONDAY + DAY, 2000),
      drill('pll/t', MONDAY + 2 * DAY, 500, true),
    ];

    expect(progressByCase(drills, MONDAY).get('pll/t')).toMatchObject({ box: 1, averageMs: 2000 });
  });

  it('marks a case known from box 3, and keeps it in the top box', () => {
    const drills = [0, 1, 2, 3, 4, 5].map((index) => drill('pll/t', MONDAY + index * DAY, 2000));

    expect(progressByCase(drills, MONDAY).get('pll/t')).toMatchObject({ box: 4, state: 'known' });
  });

  it('moves a case once a day, on its first drill, and counts the time of the others', () => {
    const passed = [2000, 1000, 1500].map((ms, index) => drill('pll/t', MONDAY + index, ms));
    const failedFirst = [true, false].map((failed, index) =>
      drill('pll/y', MONDAY + index, 1000, failed),
    );

    expect(progressByCase(passed, MONDAY).get('pll/t')).toMatchObject({ box: 1, averageMs: 1500 });
    expect(progressByCase(failedFirst, MONDAY).get('pll/y')?.box).toBe(1);
  });

  describe('with a state set by hand', () => {
    const byHand = (state: CaseState['state'], deletedAt: number | null = null): CaseState => ({
      id: 'pll/t',
      state,
      createdAt: MONDAY,
      updatedAt: MONDAY,
      deletedAt,
    });

    it('takes a case never drilled as known or in progress', () => {
      expect(progressByCase([], MONDAY, [byHand('known')]).get('pll/t')).toMatchObject({
        state: 'known',
        due: false,
        averageMs: null,
      });
      expect(progressByCase([], MONDAY + DAY, [byHand('learning')]).get('pll/t')).toMatchObject({
        state: 'learning',
        due: true,
      });
    });

    it('forgets the drills before it, not the ones after', () => {
      const before = drill('pll/t', MONDAY - DAY, 2000);

      expect(progressByCase([before], MONDAY, [byHand('new')]).has('pll/t')).toBe(false);
      expect(
        progressByCase([before, drill('pll/t', MONDAY + 1, 9000, true)], MONDAY, [
          byHand('known'),
        ]).get('pll/t')?.box,
      ).toBe(1);
      expect(progressByCase([before], MONDAY, [byHand('new', MONDAY)]).get('pll/t')?.box).toBe(1);
    });
  });

  it('leaves out deleted drills and cases never drilled', () => {
    const deleted = { ...drill('pll/t', MONDAY, 2000), deletedAt: MONDAY };

    expect(progressByCase([deleted], MONDAY).size).toBe(0);
  });
});

describe('targetMs', () => {
  it('is the mean of the last timed drills of the set, once it has enough', () => {
    const drills = [drill('pll/t', MONDAY, 1000), drill('pll/y', MONDAY + 1, 2000)];

    expect(targetMs(drills, { setId: 'pll', caseId: 'pll/t' })).toBeNull();
    expect(
      targetMs([...drills, drill('pll/h', MONDAY + 2, 3000)], { setId: 'pll', caseId: 'pll/t' }),
    ).toBe(2000);
  });

  it('measures each cross length against itself', () => {
    const cross = (moves: number, timeMs: number): Drill => ({
      ...drill(`cross/${moves}`, MONDAY + moves, timeMs),
      setId: 'cross',
    });
    const drills = [cross(1, 1000), cross(1, 1000), cross(1, 1000), cross(6, 9000)];

    expect(targetMs(drills, { setId: 'cross', caseId: 'cross/1' })).toBe(1000);
    expect(targetMs(drills, { setId: 'cross', caseId: 'cross/6' })).toBeNull();
  });
});
