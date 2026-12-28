import { AlgorithmSetId } from '../../../core/drill';
import { EventId } from '../../../shared/cubes/events';
import { Penalty } from '../../../shared/solves/solve';
import { EXPERT_DAYS, LESSONS, REVIEWS } from './demo-expert-lessons';

export interface ExpertSolve {
  createdAt: number;
  timeMs: number;
  penalty: Penalty;
}

export interface ExpertDrill {
  setId: AlgorithmSetId;
  caseId: string;
  createdAt: number;
  recognitionMs: number;
  executionMs: number;
  failed: boolean;
}

interface Discipline {
  firstDay: number;
  // Solves of a usual day, in the first month and in the last.
  perDay: [number, number];
  // The average, in seconds, after so many days.
  milestones: [number, number][];
}

export const EXPERT_EVENTS: Partial<Record<EventId, Discipline>> = {
  '333': {
    firstDay: 0,
    perDay: [6, 19],
    milestones: [
      [0, 260],
      [7, 140],
      [30, 82],
      [75, 55],
      [130, 41],
      [200, 31],
      [330, 22.5],
      [480, 17.6],
      [700, 14.2],
      [950, 11.9],
      [1250, 10.1],
      [1550, 8.9],
      [EXPERT_DAYS, 8.1],
    ],
  },
  '333oh': {
    firstDay: 420,
    perDay: [2, 3.5],
    milestones: [
      [420, 62],
      [520, 41],
      [700, 29],
      [1000, 21.5],
      [1400, 16.6],
      [EXPERT_DAYS, 13.9],
    ],
  },
  '222': {
    firstDay: 240,
    perDay: [2.5, 2],
    milestones: [
      [240, 17],
      [330, 9.5],
      [500, 6.4],
      [900, 4.2],
      [1400, 3.1],
      [EXPERT_DAYS, 2.6],
    ],
  },
};

// A new method costs time before it pays: day, share lost, days to get it back.
const SETBACKS = [
  [75, 0.16, 30],
  [205, 0.08, 25],
  [360, 0.09, 40],
  [820, 0.12, 60],
  [1300, 0.05, 45],
] as const;
// Holidays, an injury: first day, days without a cube.
const BREAKS = [
  [168, 9],
  [540, 14],
  [905, 12],
  [1118, 26],
  [1268, 13],
  [1640, 10],
] as const;

export function expertSolves(event: EventId, now: number, random: () => number): ExpertSolve[] {
  const discipline = EXPERT_EVENTS[event];
  if (discipline === undefined) {
    return [];
  }
  const { firstDay, perDay, milestones } = discipline;
  const solves: ExpertSolve[] = [];
  // Good and bad weeks: each day drifts from the one before and comes back.
  let mood = 0;

  for (let day = firstDay; day <= EXPERT_DAYS; day++) {
    mood = mood * 0.88 + (random() - 0.5) * 0.035;
    const progress = (day - firstDay) / (EXPERT_DAYS - firstDay);
    if (isAway(day) || random() < 0.07) {
      continue;
    }
    const usual = perDay[0] + (perDay[1] - perDay[0]) * Math.sqrt(progress);
    const count = Math.max(1, Math.round(usual * (0.35 + random() * 1.3)));
    const average = averageOn(milestones, day) * (1 + mood + setback(day));
    // A beginner's times are all over the place, an expert's hold in a narrow band.
    const spread = 0.17 - 0.08 * progress;
    // An evening, ended early enough to stay in the past today.
    let at = startOfDay(now, EXPERT_DAYS - day) + (17 + random() * 3) * 3_600_000;

    for (let index = 0; index < count; index++) {
      const warmUp = index < 4 ? 0.05 - index * 0.012 : 0;
      const slip = random() < 0.05 ? 0.15 + random() * 0.35 : 0;
      const timeMs = Math.round(average * (1 + warmUp + slip + bell(random) * spread) * 1000);
      at += timeMs + 25_000 + random() * 20_000;
      if (at < now) {
        solves.push({ createdAt: Math.round(at), timeMs, penalty: penaltyOf(random()) });
      }
    }
  }

  return solves;
}

export function expertDrills(now: number, random: () => number): ExpertDrill[] {
  return LESSONS.flatMap(({ cases, days: [first, length, last], seconds, seeing }) =>
    cases.flatMap(({ setId, caseId }, index) => {
      const learnt = first + Math.floor((index / cases.length) * length);
      // Some cases never come easily.
      const hard = 0.85 + random() * 0.45;
      const slow = seeing * (0.8 + random() * 0.4);
      const drills: ExpertDrill[] = [];

      for (const day of reviewDays(learnt, last, random)) {
        const known = day - learnt;
        // Quick gains in the first weeks, then years of polishing.
        const left = 0.65 * Math.exp(-known / 25) + 0.35 * Math.exp(-known / 420);
        const base = (seconds[1] + (seconds[0] - seconds[1]) * left) * hard;
        const tries = known < 8 ? 3 : 2;

        for (let attempt = 0; attempt < tries; attempt++) {
          const timeMs = base * (1 + bell(random) * 0.14 - attempt * 0.03) * 1000;
          const createdAt =
            startOfDay(now, EXPERT_DAYS - day) + 16 * 3_600_000 + (index * 4 + attempt) * 20_000;
          if (createdAt < now) {
            drills.push({
              setId,
              caseId,
              createdAt,
              recognitionMs: Math.round(timeMs * slow),
              executionMs: Math.round(timeMs * (1 - slow)),
              failed: random() < 0.02 + 0.16 * left,
            });
          }
        }
      }

      return drills;
    }),
  );
}

function reviewDays(learnt: number, last: number, random: () => number): number[] {
  const days = REVIEWS.map((after) => learnt + after);
  while (days[days.length - 1] < last) {
    days.push(days[days.length - 1] + 70 + Math.round(random() * 45));
  }

  return days.filter((day) => day <= last && !isAway(day));
}

// Between two milestones the time falls by the same share each day, never in a straight line.
function averageOn(milestones: readonly [number, number][], day: number): number {
  const next = milestones.findIndex(([at]) => at >= day);
  if (next <= 0) {
    return milestones[0][1];
  }
  const [[start, slow], [end, fast]] = [milestones[next - 1], milestones[next]];

  return slow * (fast / slow) ** ((day - start) / (end - start));
}

function setback(day: number): number {
  return SETBACKS.reduce(
    (sum, [start, share, length]) =>
      day < start ? sum : sum + share * Math.exp(-(day - start) / length),
    0,
  );
}

function isAway(day: number): boolean {
  return BREAKS.some(([start, length]) => day >= start && day < start + length);
}

// Around 0, one time in three beyond 1 either way.
function bell(random: () => number): number {
  return (random() + random() + random() + random() - 2) * Math.sqrt(3);
}

function penaltyOf(chance: number): Penalty {
  return chance < 0.012 ? 'DNF' : chance < 0.034 ? '+2' : 'none';
}

function startOfDay(now: number, daysAgo: number): number {
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - daysAgo);

  return day.getTime();
}
