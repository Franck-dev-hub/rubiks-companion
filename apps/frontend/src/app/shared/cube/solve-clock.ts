import { CubeMove } from './cube-driver';

// Below this, a fit on a handful of points is noisier than Bluetooth's delay.
const MIN_FITTED_MOVES = 10;
// Real cube clocks drift by under 1%: further off, the timestamps are broken.
const MAX_SKEW = 0.05;

// From the first move to the solving one, on the cube's clock fitted to the device's, as csTimer does.
export function solveDurationMs(moves: readonly CubeMove[]): number {
  const first = moves[0];
  const last = moves.at(-1);
  if (first === undefined || last === undefined) {
    return 0;
  }
  const hostDuration = last.hostMs - first.hostMs;
  if (moves.length < MIN_FITTED_MOVES || moves.some((move) => move.cubeMs === null)) {
    return hostDuration;
  }

  const slope = fittedSlope(moves.map((move) => [move.cubeMs as number, move.hostMs]));
  if (slope === null || Math.abs(slope - 1) > MAX_SKEW) {
    return hostDuration;
  }

  return Math.round(slope * ((last.cubeMs as number) - (first.cubeMs as number)));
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
