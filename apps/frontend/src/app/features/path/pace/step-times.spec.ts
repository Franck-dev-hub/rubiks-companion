import { ADVICE, Goal } from './pace-advice';
import { stepTargets } from './step-times';

const goal = (seconds: number, set: Goal['set'] = null): Goal => ({
  time: seconds * 100,
  work: 'planned',
  set,
});
const seconds = (each: Goal) => stepTargets(each).map((target) => target.seconds);

describe('stepTargets', () => {
  it('gives the times of the source, and those between two of its lines', () => {
    expect(seconds(goal(50))).toEqual([6, 28, 7, 9]);
    expect(seconds(goal(45))).toEqual([5.5, 24.5, 6.5, 8.5]);
    expect(seconds(goal(10))).toEqual([1.2, 5, 1.7, 2.2]);
  });

  it('says nothing where the source is silent', () => {
    expect(stepTargets(goal(75))).toEqual([]);
    expect(stepTargets(goal(9))).toEqual([]);
  });

  it('adds up to the goal, give or take the rounding', () => {
    for (const each of ADVICE.cfop.filter(({ time }) => time >= 1_000 && time <= 6_000)) {
      const total = seconds(each).reduce((sum, time) => sum + time, 0);
      expect(Math.abs(total - each.time / 100), `${each.time}`).toBeLessThanOrEqual(1);
    }
  });

  it('marks the step the advice is about, and opens the set of the level', () => {
    const worked = (each: Goal) => stepTargets(each).find((target) => target.worked)?.step;

    expect(worked(goal(50, 'cross'))).toBe('cross');
    expect(worked(goal(35, 'pll'))).toBe('pll');
    expect(worked(goal(15))).toBeUndefined();
    expect(stepTargets(goal(50)).map(({ set }) => set)).toEqual([
      'cross',
      'f2l',
      'oll-2look',
      'pll-2look',
    ]);
    expect(stepTargets(goal(17)).map(({ set }) => set)).toEqual(['cross', 'f2l', 'oll', 'pll']);
  });
});
