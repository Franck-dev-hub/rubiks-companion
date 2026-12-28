import { Range, isWithin } from '../../shared/charts/stats-period.service';
import { rollingAverages, trimOf } from '../../shared/solves/averages';
import { Solve } from '../../shared/solves/solve';
import { Result, resultOf } from '../../shared/solves/solve-time';

export type SeriesKind = 'pb' | 'mo3' | 'ao5' | 'ao12' | 'ao100';

export interface Solved {
  at: number;
  // Hundredths of a second, as all the times below.
  time: Result;
}

export interface BestTime {
  at: number;
  time: number;
}

export interface Series {
  kind: SeriesKind;
  // One per solve: its own time, or the average it closed, null until there are enough.
  values: (Result | null)[];
  // Each value that beat all the earlier ones.
  records: BestTime[];
}

export interface Figure {
  kind: SeriesKind;
  // Of the period.
  best: number | null;
  // Of all time.
  record: BestTime | null;
  latest: Result | null;
}

// Oldest first.
export function solvedOf(newestFirst: readonly Solve[]): Solved[] {
  return newestFirst
    .map(({ createdAt, timeMs, penalty }) => ({ at: createdAt, time: resultOf(timeMs, penalty) }))
    .reverse();
}

export function seriesOf(kind: SeriesKind, solved: readonly Solved[]): Series {
  const times = solved.map(({ time }) => time);
  const count = Number(kind.slice(2));
  const values =
    kind === 'pb' ? times : rollingAverages(count, kind === 'mo3' ? 0 : trimOf(count), times);
  const records: BestTime[] = [];
  values.forEach((time, index) => {
    if (typeof time === 'number' && time < (records.at(-1)?.time ?? Infinity)) {
      records.push({ at: solved[index].at, time });
    }
  });

  return { kind, values, records };
}

export function figureOf(
  { kind, values, records }: Series,
  solved: readonly Solved[],
  range: Range,
): Figure {
  const best = values.reduce<number>(
    (lowest, time, index) =>
      typeof time === 'number' && isWithin(range, solved[index].at)
        ? Math.min(lowest, time)
        : lowest,
    Infinity,
  );

  return {
    kind,
    best: best === Infinity ? null : best,
    record: records.at(-1) ?? null,
    latest: values.at(-1) ?? null,
  };
}

// The solves with a time. A DNF has none.
export function timesOf(solved: readonly Solved[], range: Range): number[] {
  return solved
    .filter(({ at }) => isWithin(range, at))
    .map(({ time }) => time)
    .filter((time): time is number => time !== 'DNF');
}
