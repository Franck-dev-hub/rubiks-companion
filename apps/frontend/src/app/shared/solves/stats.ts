import { rollingAverages, trimOf } from './averages';
import { Solve } from './solve';
import { Result, resultOf } from './solve-time';

export type Record = 'pb' | 'ao5' | 'ao12' | 'ao100';

export function bestSingle(solves: readonly Solve[]): number | null {
  const times = solves
    .map((solve) => resultOf(solve.timeMs, solve.penalty))
    .filter((result): result is number => result !== 'DNF');

  return times.length === 0 ? null : Math.min(...times);
}

// The solves that beat every earlier one when they were done: a session's record history.
export function personalBests(newestFirst: readonly Solve[]): Set<string> {
  const bests = new Set<string>();
  let best = Number.POSITIVE_INFINITY;
  for (const solve of [...newestFirst].reverse()) {
    const result = resultOf(solve.timeMs, solve.penalty);
    if (result !== 'DNF' && result < best) {
      best = result;
      bests.add(solve.id);
    }
  }

  return bests;
}

// The solves that closed an average of `count` better than every earlier one.
export function averageBests(count: number, newestFirst: readonly Solve[]): Set<string> {
  const oldestFirst = [...newestFirst].reverse();
  const averages = rollingAverages(
    count,
    trimOf(count),
    oldestFirst.map((solve) => resultOf(solve.timeMs, solve.penalty)),
  );
  const bests = new Set<string>();
  let best = Number.POSITIVE_INFINITY;
  averages.forEach((average, index) => {
    if (typeof average === 'number' && average < best) {
      best = average;
      bests.add(oldestFirst[index].id);
    }
  });

  return bests;
}

// The last `count` solves, newest first, without the best and worst 5% (one each for ao5 and ao12).
export function averageOf(count: number, newestFirst: readonly Solve[]): Result | null {
  if (newestFirst.length < count) {
    return null;
  }

  const trimmed = Math.ceil(count * 0.05);
  const kept = newestFirst
    .slice(0, count)
    .map((solve) => resultOf(solve.timeMs, solve.penalty))
    .map((result) => (result === 'DNF' ? Number.POSITIVE_INFINITY : result))
    .sort((a, b) => a - b)
    .slice(trimmed, count - trimmed);

  if (kept.some((time) => time === Number.POSITIVE_INFINITY)) {
    return 'DNF';
  }

  // WCA Regulation 9f1: an average is rounded to the nearest hundredth.
  return Math.round(kept.reduce((sum, time) => sum + time, 0) / kept.length);
}

// The last 3 solves, newest first, no trimming. WCA Regulation 9f11: one DNF makes it a DNF.
export function meanOf3(newestFirst: readonly Solve[]): Result | null {
  if (newestFirst.length < 3) {
    return null;
  }

  const results = newestFirst.slice(0, 3).map((solve) => resultOf(solve.timeMs, solve.penalty));
  if (results.includes('DNF')) {
    return 'DNF';
  }

  // WCA Regulation 9f1: a mean is rounded to the nearest hundredth.
  return Math.round((results as number[]).reduce((sum, time) => sum + time, 0) / 3);
}
