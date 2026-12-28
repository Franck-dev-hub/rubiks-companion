import { Result } from './solve-time';

// The average each result closes, oldest first, null until there are enough.
// Its window stays sorted from one to the next: an import holds thousands of solves.
export function rollingAverages(
  count: number,
  trimmed: number,
  oldestFirst: readonly Result[],
): (Result | null)[] {
  const times = oldestFirst.map((result) => (result === 'DNF' ? Number.POSITIVE_INFINITY : result));
  const sorted: number[] = [];

  return times.map((time, index) => {
    const place = sorted.findIndex((each) => each > time);
    sorted.splice(place === -1 ? sorted.length : place, 0, time);
    if (sorted.length > count) {
      sorted.splice(sorted.indexOf(times[index - count]), 1);
    }
    if (sorted.length < count) {
      return null;
    }
    const kept = sorted.slice(trimmed, count - trimmed);

    return kept.at(-1) === Number.POSITIVE_INFINITY ? 'DNF' : mean(kept);
  });
}

// WCA Regulation 9f1: an average is rounded to the nearest hundredth.
export function mean(values: readonly number[]): number {
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

// What an average leaves out at each end: the best and worst 5%.
export function trimOf(count: number): number {
  return Math.ceil(count * 0.05);
}
