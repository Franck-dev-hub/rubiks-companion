import { CubeMove } from './cube-driver';
import { solveMoves } from './solve-clock';

function moves(count: number, skew: number, delays: readonly number[] = [0]): CubeMove[] {
  return Array.from({ length: count }, (_, index) => {
    const real = index * 250;

    return {
      move: index % 2 === 0 ? 'R' : "U'",
      cubeMs: 5_000 + Math.round(real * (1 + skew)),
      hostMs: 90_000 + real + delays[index % delays.length],
    };
  });
}

const durationOf = (solved: readonly CubeMove[]): number | undefined =>
  solveMoves(solved).at(-1)?.atMs;

describe('solveMoves', () => {
  it('removes the Bluetooth delay and the cube clock drift', () => {
    const solved = moves(40, 0.004, [0, 60, 15, 40, 5, 25]);

    expect(Math.abs((durationOf(solved) ?? 0) - 9_750)).toBeLessThanOrEqual(10);
  });

  it('times each move from the first one, on the fitted clock, in whole milliseconds', () => {
    const timed = solveMoves(moves(40, 0.004, [0, 60, 15, 40, 5, 25]));

    expect(timed[0]).toEqual({ move: 'R', atMs: 0 });
    expect(timed[1].move).toBe("U'");
    timed.forEach(({ atMs }, index) => {
      expect(Number.isInteger(atMs)).toBe(true);
      expect(Math.abs(atMs - index * 250)).toBeLessThanOrEqual(10);
    });
  });

  it('falls back on the device clock with too few moves to fit', () => {
    const solved = moves(4, 0.004, [0, 30]);

    expect(solveMoves(solved).map(({ atMs }) => atMs)).toEqual(
      solved.map(({ hostMs }) => hostMs - solved[0].hostMs),
    );
    expect(durationOf(solved)).toBe(solved[3].hostMs - solved[0].hostMs);
  });

  it('falls back on the device clock when the cube has no clock, or one far off', () => {
    const noClock = moves(20, 0).map((move) => ({ ...move, cubeMs: null }));
    const farOff = moves(20, 0.2, [0, 30]);

    expect(durationOf(noClock)).toBe(4_750);
    expect(durationOf(farOff)).toBe(4_780);
    expect(solveMoves(farOff)[1].atMs).toBe(280);
  });

  it('gives no move for no move', () => {
    expect(solveMoves([])).toEqual([]);
  });
});
