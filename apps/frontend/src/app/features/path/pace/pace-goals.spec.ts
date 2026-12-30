import { EventId } from '../../../shared/cubes/events';
import { Solve } from '../../../shared/solves/solve';
import { SOLVING_METHODS } from '../../../shared/training/solving-method';
import { ADVICE } from './pace-advice';
import { goalIndex, goalsOf, paceOf, roundTime } from './pace-goals';

// Newest first, as the service gives them.
const solves = (times: number[], event: EventId = '333'): Solve[] =>
  times.map(
    (timeMs, index) =>
      ({ id: `${index}`, event, timeMs, penalty: 'none', deletedAt: null }) as Solve,
  );

describe('pace goals', () => {
  it('waits for twelve solves, then follows the current average', () => {
    expect(paceOf(solves(Array(11).fill(50_000)), '333')).toMatchObject({
      missing: 1,
      reference: null,
    });
    // Faster before, slower now: the step is that of now.
    const pace = paceOf(solves([...Array(12).fill(50_000), ...Array(12).fill(30_000)]), '333');
    expect(pace).toMatchObject({ missing: 0, latest: 5_000, reference: 5_000 });
  });

  it('counts the solves of the puzzle, done with both hands and open eyes', () => {
    const other = [...solves([10_000], '333oh'), ...solves([10_000], '222')];

    expect(paceOf([...other, ...solves([50_000])], '333')).toMatchObject({ missing: 11 });
  });

  it('opens at the first time the average is not under', () => {
    const goals = goalsOf('333', 'cfop');
    const step = (reference: number | null) => goals[goalIndex(goals, reference)].time;

    expect(step(null)).toBe(18_000);
    expect(step(5_275)).toBe(5_000);
    expect(step(5_000)).toBe(5_000);
    expect(step(50)).toBe(100);
  });

  it.each(SOLVING_METHODS)('goes down from three minutes to one second: %s', (method) => {
    const times = ADVICE[method].map(({ time }) => time);

    expect(times).toEqual([...new Set(times)].sort((a, b) => b - a));
    expect([times[0], times.at(-1)]).toEqual([18_000, 100]);
    expect(ADVICE[method].every(({ work }) => work !== null)).toBe(true);
  });

  it('keeps the times without advice on the other puzzles', () => {
    const goals = goalsOf('444', 'cfop');

    expect(goals[0].time).toBe(90_000);
    expect(goals.every(({ work }) => work === null)).toBe(true);
  });

  it('writes a goal in minutes from a minute up', () => {
    expect([roundTime(9_000), roundTime(4_500)]).toEqual(['1:30', '45 s']);
  });
});
