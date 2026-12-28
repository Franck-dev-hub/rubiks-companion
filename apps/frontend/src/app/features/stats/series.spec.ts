import { Solve } from '../../shared/solves/solve';
import { figureOf, seriesOf, solvedOf, timesOf } from './series';

const solve = (createdAt: number, timeMs: number, penalty: Solve['penalty'] = 'none') =>
  ({ createdAt, timeMs, penalty }) as Solve;
const every = (count: number, timeAt: (index: number) => number) =>
  Array.from({ length: count }, (_, at) => ({ at, time: timeAt(at) }));
const since = (at: number) => ({ since: at, until: Infinity });

describe('stats series', () => {
  it('reads the solves oldest first, with the penalty in the time', () => {
    const solved = solvedOf([solve(3, 10_000, '+2'), solve(2, 9_000, 'DNF'), solve(1, 10_000)]);

    expect(solved).toEqual([
      { at: 1, time: 1000 },
      { at: 2, time: 'DNF' },
      { at: 3, time: 1200 },
    ]);
    expect(timesOf(solved, since(2))).toEqual([1200]);
  });

  it('keeps each record with its date, a tie never', () => {
    const solved = every(4, (index) => [2000, 1900, 1900, 1800][index]);

    expect(seriesOf('pb', solved).records).toEqual([
      { at: 0, time: 2000 },
      { at: 1, time: 1900 },
      { at: 3, time: 1800 },
    ]);
  });

  it('tells the best of the period from the record of all time', () => {
    const solved = every(20, (index) => (index < 10 ? 1000 : 2000));

    expect(figureOf(seriesOf('ao5', solved), solved, since(15))).toEqual({
      kind: 'ao5',
      best: 2000,
      record: { at: 4, time: 1000 },
      latest: 2000,
    });
    expect(figureOf(seriesOf('ao100', solved), solved, since(0))).toEqual({
      kind: 'ao100',
      best: null,
      record: null,
      latest: null,
    });
  });

  it('stays quick on a big import', () => {
    const solved = every(50_000, (index) => 2000 + (index % 50));
    const start = performance.now();
    seriesOf('ao100', solved);

    expect(performance.now() - start).toBeLessThan(1_500);
  });
});
