import { Puzzle } from '../../../shared/cubes/events';
import { rollingAverages, trimOf } from '../../../shared/solves/averages';
import { Solve } from '../../../shared/solves/solve';
import { Result, formatCentiseconds, resultOf } from '../../../shared/solves/solve-time';
import { SolvingMethod, hasMethods } from '../../../shared/training/solving-method';
import { ADVICE, Goal } from './pace-advice';

export const AVERAGE_OF = 12;

// The big cubes start far above.
const SLOWER = [900, 720, 600, 480, 420, 360, 300, 240];

// Where no advice is written, the times stay.
export function goalsOf(puzzle: Puzzle, method: SolvingMethod | null): readonly Goal[] {
  const advised = ADVICE[method ?? 'cfop'];

  return hasMethods(puzzle)
    ? advised
    : [...SLOWER.map((seconds) => seconds * 100), ...ADVICE.cfop.map(({ time }) => time)].map(
        (time) => ({ time, work: null, set: null }),
      );
}

export interface Pace {
  // How many solves the first average still needs.
  missing: number;
  latest: Result | null;
  // The form of the moment and the long run, once there are enough solves.
  others: readonly { kind: 'ao5' | 'ao100'; time: Result }[];
  // The solves of that average, oldest first, or the few there are.
  last: readonly Result[];
  // The last average with a time: it says which step the user is at.
  reference: number | null;
}

// Solved normally: one-handed and blindfolded are other sports.
export function paceOf(newestFirst: readonly Solve[], puzzle: Puzzle): Pace {
  const times = newestFirst
    .filter(({ event }) => event === puzzle)
    .map(({ timeMs, penalty }) => resultOf(timeMs, penalty))
    .reverse();
  const averages = rollingAverages(AVERAGE_OF, trimOf(AVERAGE_OF), times);
  const others = ([5, 100] as const).flatMap((count) => {
    // The last one alone: an import holds thousands of solves.
    const time = rollingAverages(count, trimOf(count), times.slice(-count)).at(-1) ?? null;

    return time === null ? [] : [{ kind: `ao${count}` as const, time }];
  });
  const timed = averages.filter((average) => typeof average === 'number');

  return {
    missing: Math.max(0, AVERAGE_OF - times.length),
    latest: averages.at(-1) ?? null,
    others,
    last: times.slice(-AVERAGE_OF),
    reference: timed.at(-1) ?? null,
  };
}

// The first time the average is not under, or the last one.
export function goalIndex(goals: readonly Goal[], reference: number | null): number {
  const index = goals.findIndex(({ time }) => reference === null || reference >= time);

  return index === -1 ? goals.length - 1 : index;
}

// "1:30" from a minute up, "45 s" below.
export function roundTime(time: number): string {
  return time < 6000 ? `${time / 100} s` : formatCentiseconds(time).slice(0, -3);
}
