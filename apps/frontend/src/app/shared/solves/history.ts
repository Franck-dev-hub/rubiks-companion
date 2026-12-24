import { NumberedSolve } from './solve-sheet';
import { Solve } from './solve';
import { resultOf } from './solve-time';

export interface HistoryDay {
  // Local calendar day, 'YYYY-MM-DD'.
  key: string;
  // Midnight of that day, local time.
  start: number;
  solves: NumberedSolve[];
  // Mean of the counted solves, in centiseconds: a DNF is left out, as a day has no ranking rule.
  mean: number | null;
}

export type ScrubberMark =
  | { kind: 'today' | 'yesterday'; day: string }
  | { kind: 'day'; day: string; start: number }
  | { kind: 'month'; day: string; start: number };

// Recent days get a mark each, older ones one per month, so the scrubber fits on a phone.
const RECENT_DAYS = 4;
const MAX_MARKS = 10;

function midnight(time: number): number {
  const date = new Date(time);

  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function keyOf(time: number): string {
  const date = new Date(time);
  const pad = (value: number): string => String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Newest first, numbered in the session oldest first, as the timer lists them.
export function groupByDay(newestFirst: readonly Solve[]): HistoryDay[] {
  const days: HistoryDay[] = [];
  for (const [index, solve] of newestFirst.entries()) {
    const key = keyOf(solve.createdAt);
    let day = days.at(-1);
    if (day?.key !== key) {
      day = { key, start: midnight(solve.createdAt), solves: [], mean: null };
      days.push(day);
    }
    day.solves.push({ solve, number: newestFirst.length - index });
  }

  for (const day of days) {
    const counted = day.solves
      .map(({ solve }) => resultOf(solve.timeMs, solve.penalty))
      .filter((result): result is number => result !== 'DNF');
    day.mean =
      counted.length === 0
        ? null
        : Math.round(counted.reduce((sum, result) => sum + result, 0) / counted.length);
  }

  return days;
}

export function scrubberMarks(days: readonly HistoryDay[], now: number): ScrubberMark[] {
  if (days.length < 3) {
    return [];
  }

  const today = midnight(now);
  const yesterday = midnight(today - 1);
  const marks: ScrubberMark[] = [];
  let lastMonth: string | null = null;
  for (const [index, day] of days.entries()) {
    if (day.start === today) {
      marks.push({ kind: 'today', day: day.key });
    } else if (day.start === yesterday) {
      marks.push({ kind: 'yesterday', day: day.key });
    } else if (index < RECENT_DAYS) {
      marks.push({ kind: 'day', day: day.key, start: day.start });
    } else if (day.key.slice(0, 7) !== lastMonth) {
      marks.push({ kind: 'month', day: day.key, start: day.start });
    }
    lastMonth = day.key.slice(0, 7);
  }

  return marks.length <= MAX_MARKS ? marks : thin(marks);
}

// Keeps the first and last marks, and others evenly spread between them.
function thin(marks: readonly ScrubberMark[]): ScrubberMark[] {
  const step = (marks.length - 1) / (MAX_MARKS - 1);

  return Array.from({ length: MAX_MARKS }, (_, index) => marks[Math.round(index * step)]);
}
