import { Penalty, Solve } from './solve';
import { averageBests, averageOf, bestSingle, meanOf3, personalBests } from './stats';

function solve(timeMs: number, penalty: Penalty = 'none'): Solve {
  return {
    id: crypto.getRandomValues(new Uint32Array(1))[0].toString(),
    cubeId: 'cube',
    event: '333',
    sessionId: 'session',
    scramble: { moves: "R U R' U'", source: 'generated' },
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

describe('meanOf3', () => {
  it('needs three solves', () => {
    expect(meanOf3([solve(1_000), solve(2_000)])).toBeNull();
  });

  it('averages the last three, without trimming, rounded to the hundredth', () => {
    expect(meanOf3([solve(10_000), solve(10_010), solve(10_000), solve(99_000)])).toBe(1000);
  });

  it('is a DNF as soon as one solve is', () => {
    expect(meanOf3([solve(10_000), solve(11_000, 'DNF'), solve(12_000)])).toBe('DNF');
  });
});

describe('personalBests', () => {
  it('marks each solve that beat every earlier one, +2 counted, a tie or a DNF never', () => {
    const oldestFirst = [
      solve(12_000),
      solve(13_000),
      solve(11_000, 'DNF'),
      solve(11_500),
      solve(11_500),
      solve(9_000, '+2'),
      solve(10_990),
    ];

    const bests = personalBests([...oldestFirst].reverse());

    expect(oldestFirst.map((each) => bests.has(each.id))).toEqual([
      true,
      false,
      false,
      true,
      false,
      true,
      true,
    ]);
  });
});

describe('averageBests', () => {
  it('marks the solve that closed each better average, from the first full one', () => {
    const oldestFirst = [10_000, 10_000, 10_000, 10_000, 10_000, 20_000, 8_000, 8_000, 8_000].map(
      (time) => solve(time),
    );
    const newestFirst = [...oldestFirst].reverse();

    const bests = averageBests(5, newestFirst);

    // 10.00 at the fifth, 10.00 again (no gain), 10.00 again, then 9.33 at the eighth, 8.67 at the ninth.
    expect([...bests]).toEqual([oldestFirst[4].id, oldestFirst[7].id, oldestFirst[8].id]);
  });
});
