import { Penalty, Solve } from './solve';
import { averageOf, bestSingle } from './stats';

function solve(timeMs: number, penalty: Penalty = 'none'): Solve {
  return {
    id: crypto.getRandomValues(new Uint32Array(1))[0].toString(),
    sessionId: 'default',
    scramble: "R U R' U'",
    timeMs,
    penalty,
    source: 'manual',
    moves: null,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  };
}

describe('bestSingle', () => {
  it('is null without solves', () => {
    expect(bestSingle([])).toBeNull();
  });

  it('ignores DNF and counts +2', () => {
    expect(bestSingle([solve(9_000, 'DNF'), solve(10_000, '+2'), solve(11_500)])).toBe(1150);
  });

  it('is null when every solve is a DNF', () => {
    expect(bestSingle([solve(9_000, 'DNF')])).toBeNull();
  });
});

describe('averageOf', () => {
  it('is null with fewer solves than asked', () => {
    expect(averageOf(5, [solve(10_000), solve(11_000)])).toBeNull();
  });

  it('drops the best and the worst of five', () => {
    const solves = [10_000, 12_000, 11_000, 9_000, 20_000].map((time) => solve(time));

    expect(averageOf(5, solves)).toBe(1100);
  });

  it('rounds the mean to the nearest hundredth', () => {
    const solves = [10_000, 10_010, 10_010, 20_000, 9_000].map((time) => solve(time));

    // (1000 + 1001 + 1001) / 3 = 1000.67
    expect(averageOf(5, solves)).toBe(1001);
  });

  it('counts one DNF as the worst solve', () => {
    const solves = [
      solve(10_000),
      solve(11_000),
      solve(12_000),
      solve(13_000),
      solve(5_000, 'DNF'),
    ];

    expect(averageOf(5, solves)).toBe(1200);
  });

  it('is DNF with two DNF', () => {
    const solves = [solve(10_000), solve(11_000), solve(12_000), solve(1, 'DNF'), solve(1, 'DNF')];

    expect(averageOf(5, solves)).toBe('DNF');
  });

  it('applies a +2 before trimming', () => {
    const solves = [solve(10_000, '+2'), solve(11_000), solve(11_000), solve(9_000), solve(30_000)];

    // 12.00 + 11.00 + 11.00, 9.00 and 30.00 dropped
    expect(averageOf(5, solves)).toBe(1133);
  });

  it('uses only the newest solves', () => {
    const solves = [10_000, 10_000, 10_000, 10_000, 10_000, 60_000, 60_000].map((time) =>
      solve(time),
    );

    expect(averageOf(5, solves)).toBe(1000);
  });

  it('drops one best and one worst of twelve', () => {
    const times = [
      5_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 10_000, 50_000,
    ];

    expect(
      averageOf(
        12,
        times.map((time) => solve(time)),
      ),
    ).toBe(1000);
  });
});
