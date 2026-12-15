import { CubeMove } from './cube-driver';
import { solveDurationMs } from './solve-clock';

function moves(count: number, skew: number, delays: readonly number[] = [0]): CubeMove[] {
  return Array.from({ length: count }, (_, index) => {
    const real = index * 250;

    return {
      move: 'R',
      cubeMs: 5_000 + Math.round(real * (1 + skew)),
      hostMs: 90_000 + real + delays[index % delays.length],
    };
  });
}

describe('solveDurationMs', () => {
  it('removes the Bluetooth delay and the cube clock drift', () => {
    const solved = moves(40, 0.004, [0, 60, 15, 40, 5, 25]);

    expect(Math.abs(solveDurationMs(solved) - 9_750)).toBeLessThanOrEqual(10);
  });

  it('falls back on the device clock with too few moves to fit', () => {
    const solved = moves(4, 0.004, [0, 30]);

    expect(solveDurationMs(solved)).toBe(solved[3].hostMs - solved[0].hostMs);
  });

  it('falls back on the device clock when the cube has no clock, or one far off', () => {
    const noClock = moves(20, 0).map((move) => ({ ...move, cubeMs: null }));
    const farOff = moves(20, 0.2);

    expect(solveDurationMs(noClock)).toBe(4_750);
    expect(solveDurationMs(farOff)).toBe(4_750);
  });

  it('gives 0 for no move', () => {
    expect(solveDurationMs([])).toBe(0);
  });
});
