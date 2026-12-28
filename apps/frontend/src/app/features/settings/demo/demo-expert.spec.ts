import { expertDrills, expertSolves } from './demo-expert';
import { EXPERT_DAYS } from './demo-expert-lessons';

const NOW = new Date(2026, 5, 15, 12).getTime();
const DAY = 24 * 60 * 60 * 1000;

// The same draw on every run.
function draw(): () => number {
  let seed = 7;

  return () => {
    seed = (seed * 16807) % 2147483647;

    return seed / 2147483647;
  };
}

describe('the expert of the demo', () => {
  const mean = (times: number[]): number =>
    times.reduce((sum, time) => sum + time, 0) / times.length / 1000;

  it('goes from minutes to an expert time in five years, never in the future', () => {
    const solves = expertSolves('333', NOW, draw());
    const times = solves.map(({ timeMs }) => timeMs);

    expect(solves.length).toBeGreaterThan(20_000);
    expect(mean(times.slice(0, 20))).toBeGreaterThan(100);
    expect(mean(times.slice(-100))).toBeLessThan(10);
    expect(solves.every(({ createdAt }) => createdAt < NOW)).toBe(true);
    expect(solves[0].createdAt).toBeGreaterThan(NOW - (EXPERT_DAYS + 1) * DAY);
    expect(expertSolves('444', NOW, draw())).toEqual([]);
  });

  it('gets faster at the cases it drills', () => {
    const drills = expertDrills(NOW, draw())
      .filter(({ caseId }) => caseId === 'pll/t')
      .sort((a, b) => a.createdAt - b.createdAt)
      .map(({ recognitionMs, executionMs }) => recognitionMs + executionMs);

    expect(mean(drills.slice(-5))).toBeLessThan(mean(drills.slice(0, 5)) / 2);
  });
});
