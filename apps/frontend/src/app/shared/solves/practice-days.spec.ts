import { levelsOf, midnight, practiceDays } from './practice-days';

const at = (month: number, day: number, hour = 12) =>
  new Date(2026, month - 1, day, hour).getTime();

describe('practiceDays', () => {
  it('counts the solves and the drills of each local day', () => {
    const days = practiceDays(
      [at(3, 10, 0), at(3, 10, 23), at(3, 8), at(1, 1)],
      [at(3, 10)],
      at(3, 10, 8),
      3,
    );

    expect(days).toEqual([
      { start: at(3, 8, 0), solves: 1, drills: 0 },
      { start: at(3, 9, 0), solves: 0, drills: 0 },
      { start: at(3, 10, 0), solves: 2, drills: 1 },
    ]);
  });

  it('holds each day once over a year, whatever the clocks do', () => {
    const days = practiceDays([], [], at(12, 28), 365);

    expect(new Set(days.map(({ start }) => new Date(start).toDateString())).size).toBe(365);
    expect(days.every(({ start }) => midnight(start) === start)).toBe(true);
  });

  it('measures a day against the others', () => {
    const days = [0, 2, 10, 50].map((solves) => ({ start: 0, solves, drills: 0 }));

    expect(levelsOf(days)).toEqual([0, 1, 2, 3]);
    expect(levelsOf([{ start: 0, solves: 0, drills: 0 }])).toEqual([0]);
  });
});
