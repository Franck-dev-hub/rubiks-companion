import { SolveMove } from '../solves/solve';
import { CubeMove } from './cube-driver';

// Below this, a fit on a handful of points is noisier than Bluetooth's delay.
const MIN_FITTED_MOVES = 10;
// Real cube clocks drift by under 1%: further off, the timestamps are broken.
const MAX_SKEW = 0.05;

// Each move timed from the first one, on the cube's clock fitted to the device's, as csTimer does.
// Every move falls back on the device's clock together: the last one always gives the solve's time.
export function solveMoves(moves: readonly CubeMove[]): SolveMove[] {
  const first = moves[0];
  if (first === undefined) {
    return [];
  }
  const slope = fittedSlopeOf(moves);

  return moves.map(({ move, hostMs, cubeMs }) => ({
    move,
    atMs: Math.round(
      slope === null
        ? hostMs - first.hostMs
        : slope * ((cubeMs as number) - (first.cubeMs as number)),
    ),
  }));
}

function fittedSlopeOf(moves: readonly CubeMove[]): number | null {
  if (moves.length < MIN_FITTED_MOVES || moves.some((move) => move.cubeMs === null)) {
    return null;
  }
  const slope = fittedSlope(moves.map((move) => [move.cubeMs as number, move.hostMs]));

  return slope === null || Math.abs(slope - 1) > MAX_SKEW ? null : slope;
}

function fittedSlope(points: readonly [number, number][]): number | null {
  const meanX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const meanY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  let covariance = 0;
  let variance = 0;
  for (const [x, y] of points) {
    covariance += (x - meanX) * (y - meanY);
    variance += (x - meanX) ** 2;
  }

  return variance === 0 ? null : covariance / variance;
}
