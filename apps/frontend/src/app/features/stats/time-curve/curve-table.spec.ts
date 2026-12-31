import { curveRows } from './curve-table';
import { Series } from '../series';

const HOUR = 60 * 60 * 1000;

describe('curveRows', () => {
  const day = new Date(2026, 5, 10).getTime();
  const solved = [
    { at: day - 2 * 24 * HOUR, time: 1_500 },
    { at: day + HOUR, time: 'DNF' as const },
    { at: day + 2 * HOUR, time: 1_200 },
    { at: day + 3 * HOUR, time: 1_300 },
  ];
  const ao5: Series = { kind: 'ao5', values: [null, null, null, 1_400], records: [] };

  it('groups the solves of the period by day, with the averages of its last solve', () => {
    expect(curveRows(solved, [ao5], { since: day - HOUR, until: day + 24 * HOUR })).toEqual([
      { day, count: 3, best: 1_200, averages: [1_400] },
    ]);
  });

  it('gives a day of DNFs only a DNF as its best', () => {
    expect(curveRows(solved.slice(0, 2), [], { since: day, until: day + 24 * HOUR })).toEqual([
      { day, count: 1, best: 'DNF', averages: [] },
    ]);
  });
});
