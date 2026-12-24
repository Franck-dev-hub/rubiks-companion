import { Solve } from './solve';
import { groupByDay, scrubberMarks } from './history';

const at = (year: number, month: number, day: number, hour = 12): number =>
  new Date(year, month - 1, day, hour).getTime();

function solve(createdAt: number, timeMs: number, penalty: Solve['penalty'] = 'none'): Solve {
  return {
    id: String(createdAt),
    cubeId: 'cube',
    event: '333',
    sessionId: 'session',
    scramble: null,
    timeMs,
    penalty,
    source: 'manual',
    moves: null,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  };
}

describe('history', () => {
  it('groups solves by local day, numbered in the session, with each day mean', () => {
    const days = groupByDay([
      solve(at(2026, 12, 14, 18), 12_000),
      solve(at(2026, 12, 14, 9), 10_000, '+2'),
      solve(at(2026, 12, 13, 23), 9_000, 'DNF'),
    ]);

    expect(days.map((day) => day.key)).toEqual(['2026-12-14', '2026-12-13']);
    expect(days[0].solves.map(({ number }) => number)).toEqual([3, 2]);
    expect(days[0].mean).toBe(1_200);
    expect(days[1].mean).toBeNull();
  });

  it('has no scrubber for fewer than 3 days', () => {
    const days = groupByDay([solve(at(2026, 12, 14), 10_000), solve(at(2026, 12, 13), 10_000)]);

    expect(scrubberMarks(days, at(2026, 12, 14))).toEqual([]);
  });

  it('marks recent days one by one, then one mark per month', () => {
    const days = groupByDay(
      [
        at(2026, 12, 14),
        at(2026, 12, 13),
        at(2026, 12, 10),
        at(2026, 12, 8),
        at(2026, 12, 2),
        at(2026, 11, 20),
        at(2026, 11, 5),
        at(2026, 10, 1),
      ].map((time) => solve(time, 10_000)),
    );

    expect(
      scrubberMarks(days, at(2026, 12, 14, 20)).map((mark) => `${mark.kind} ${mark.day}`),
    ).toEqual([
      'today 2026-12-14',
      'yesterday 2026-12-13',
      'day 2026-12-10',
      'day 2026-12-08',
      'month 2026-11-20',
      'month 2026-10-01',
    ]);
  });

  it('keeps at most 10 marks, first and last included', () => {
    const days = groupByDay(
      Array.from({ length: 24 }, (_, month) => solve(at(2026, 12 - month, 1), 10_000)),
    );
    const marks = scrubberMarks(days, at(2026, 12, 1));

    expect(marks).toHaveLength(10);
    expect(marks[0].day).toBe('2026-12-01');
    expect(marks.at(-1)?.day).toBe(days.at(-1)?.key);
  });
});
