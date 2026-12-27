import { Penalty, Solve } from './solve';

export type Result = number | 'DNF';

// WCA Regulation 9f1: a single under 10 minutes is truncated to the hundredth.
export function resultOf(timeMs: number, penalty: Penalty): Result {
  if (penalty === 'DNF') {
    return 'DNF';
  }

  return Math.floor(timeMs / 10) + (penalty === '+2' ? 200 : 0);
}

export function formatCentiseconds(centiseconds: number): string {
  const minutes = Math.floor(centiseconds / 6000);
  const seconds = Math.floor((centiseconds % 6000) / 100);
  const hundredths = centiseconds % 100;
  const fraction = String(hundredths).padStart(2, '0');

  if (minutes === 0) {
    return `${seconds}.${fraction}`;
  }

  return `${minutes}:${String(seconds).padStart(2, '0')}.${fraction}`;
}

// A +2 keeps its mark, so the penalty shows next to the counted time.
export function formatSolve(solve: Solve): string {
  const result = resultOf(solve.timeMs, solve.penalty);

  return result === 'DNF'
    ? 'DNF'
    : formatCentiseconds(result) + (solve.penalty === '+2' ? '+' : '');
}

export function formatResult(result: Result | null): string {
  if (result === null) {
    return '-';
  }

  return result === 'DNF' ? 'DNF' : formatCentiseconds(result);
}
