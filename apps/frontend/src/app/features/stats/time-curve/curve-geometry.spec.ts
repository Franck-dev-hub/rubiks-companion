import { Solved, seriesOf } from '../series';
import { curveOf, tickLabel } from './curve-geometry';

const DAY = 24 * 60 * 60 * 1000;
const solve = (day: number, time: Solved['time']): Solved => ({ at: day * DAY, time });
const draw = (solved: Solved[], now: number | null, since = 0, until = Infinity) =>
  curveOf(
    solved,
    [seriesOf('pb', solved), seriesOf('ao5', solved), seriesOf('ao100', solved)],
    { since: since * DAY, until: until * DAY },
    350,
    now === null ? null : now * DAY,
  );

describe('curveOf', () => {
  it('draws the averages that exist, the records, and nothing without solves', () => {
    const solved = [2000, 2100, 'DNF', 1900, 2050, 1950].map((time, day) =>
      solve(day, time as Solved['time']),
    );
    const curve = draw(solved, 6)!;

    expect(curve.dots.match(/M/g)).toHaveLength(5);
    expect(curve.lines.map(({ kind }) => kind)).toEqual(['pb', 'ao5']);
    expect(curve.lines[0].records.map(({ time }) => time)).toEqual([2000, 1900]);
    expect(curve.lines[1].path.match(/[MC]/g)).toHaveLength(2);
    expect(draw([], 0)).toBeNull();
  });

  it('shows the period only, with averages that began before it', () => {
    const solved = Array.from({ length: 10 }, (_, day) => solve(day, 2000 + day));
    const curve = draw(solved, 10, 8)!;

    expect(curve.points.map(({ index }) => index)).toEqual([8, 9]);
    expect(curve.lines.map(({ kind }) => kind)).toEqual(['ao5']);
    expect(draw(solved, 40, 39)).toBeNull();
  });

  it('stops at the last solve of the dates, not today', () => {
    const solved = Array.from({ length: 10 }, (_, day) => solve(day, 2000 - day));
    const curve = draw(solved, null, 2, 6)!;

    expect(curve.points.map(({ index }) => index)).toEqual([2, 3, 4, 5]);
    expect(curve.end).toBe(5 * DAY);
    expect(curve.points.at(-1)!.x).toBeCloseTo(344);
    expect(curve.lines[0].records.at(-1)!.time).toBe(1995);
  });

  it('draws the best of the records too close to tell apart', () => {
    const solved = Array.from({ length: 400 }, (_, day) => solve(day, 3000 - day));
    const { records } = draw(solved, 400)!.lines[0];

    expect(records.length).toBeLessThan(25);
    expect(records.at(-1)!.time).toBe(2601);
  });

  it('keeps the others readable beside a solve left running', () => {
    const solved = Array.from({ length: 100 }, (_, day) =>
      solve(day, day === 50 ? 60_000 : 2000 + day),
    );

    expect(draw(solved, 100)!.ticks.at(-1)!.time).toBeLessThan(4000);
  });

  it('draws solves done at the same moment', () => {
    const curve = draw([solve(1, 2000), solve(1, 2000)], 1)!;

    expect(curve.dots).not.toContain('NaN');
    expect(curve.dates).toHaveLength(1);
  });

  it('holds an import of thousands of solves in a bounded drawing', () => {
    const solved = Array.from({ length: 40_000 }, (_, index) =>
      solve(index / 100, 2000 + ((index * 7919) % 1000)),
    );
    const curve = draw(solved, 400)!;

    expect(curve.lines[1].path.match(/[MC]/g)!.length).toBeLessThanOrEqual(350);
    expect(curve.dots.length).toBeLessThan(solved.length * 10);
  });

  it('writes the ticks as times', () => {
    expect([2000, 9000, 6000, 250].map(tickLabel)).toEqual(['20', '1:30', '1:00', '2.5']);
  });
});
