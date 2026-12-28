import { AlgorithmSetId, Drill } from '../../../core/drill';
import { Cube, Session } from '../../../shared/cubes/cube';
import { EventId, Puzzle } from '../../../shared/cubes/events';
import { Penalty, Solve } from '../../../shared/solves/solve';
import { expertDrills, expertSolves } from './demo-expert';
import { EXPERT_DAYS } from './demo-expert-lessons';

// Every id starts with it: this is how the demo data is told from the user's own, and removed.
export const DEMO_PREFIX = 'demo-';
export const DEMO_PROFILES = ['occasional', 'casual', 'regular', 'pro', 'expert'] as const;
export type DemoProfile = (typeof DEMO_PROFILES)[number];
// The expert's history is told day by day, in its own file.
type SteadyProfile = Exclude<DemoProfile, 'expert'>;

export interface DemoData {
  cubes: Cube[];
  sessions: Session[];
  solves: Solve[];
  drills: Drill[];
}

interface Practice {
  puzzle: Puzzle;
  event: EventId;
  solves: number;
  // The average, in seconds, a year ago and today.
  from: number;
  to: number;
}

const numbered = (set: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => `${set}/${index + 1}`);
// In the order they are learnt.
const CASES: Partial<Record<AlgorithmSetId, string[]>> = {
  cross: numbered('cross', 7),
  'lbl-first-layer': ['front', 'right', 'up', 'turned-right', 'turned-front'].map(
    (name) => `lbl/corner-${name}`,
  ),
  'lbl-second-layer': ['lbl/edge-right', 'lbl/edge-left', 'lbl/edge-flipped'],
  f2l: numbered('f2l', 41),
  'pll-2look': ['pll/t', 'pll/y', 'pll/ua', 'pll/ub', 'pll/h', 'pll/z'],
  pll: ['t', 'y', 'ua', 'ub', 'h', 'z', 'ja', 'jb', 'f', 'aa', 'ab', 'ra', 'rb', 'v', 'na'].map(
    (name) => `pll/${name}`,
  ),
};
const PRACTICES: Record<SteadyProfile, Practice[]> = {
  occasional: [{ puzzle: '333', event: '333', solves: 60, from: 190, to: 105 }],
  casual: [
    { puzzle: '333', event: '333', solves: 420, from: 85, to: 42 },
    { puzzle: '222', event: '222', solves: 90, from: 22, to: 12 },
  ],
  regular: [
    { puzzle: '333', event: '333', solves: 1400, from: 34, to: 21.5 },
    { puzzle: '333', event: '333oh', solves: 220, from: 62, to: 41 },
    { puzzle: '222', event: '222', solves: 260, from: 8.5, to: 5.6 },
  ],
  pro: [
    { puzzle: '333', event: '333', solves: 2600, from: 10.4, to: 8.9 },
    { puzzle: '333', event: '333oh', solves: 700, from: 17.5, to: 14.2 },
    { puzzle: '222', event: '222', solves: 400, from: 3.1, to: 2.4 },
    { puzzle: 'pyram', event: 'pyram', solves: 300, from: 5.2, to: 3.7 },
  ],
};
// The sets each one trains, how many cases of it, and the average time of a case.
const TRAINING: Record<SteadyProfile, [AlgorithmSetId, number, number][]> = {
  occasional: [
    ['lbl-first-layer', 5, 9000],
    ['lbl-second-layer', 2, 11_000],
  ],
  casual: [
    ['cross', 4, 9000],
    ['pll-2look', 5, 5200],
    ['f2l', 9, 6500],
  ],
  regular: [
    ['cross', 6, 4500],
    ['f2l', 30, 2900],
    ['pll', 12, 2600],
  ],
  pro: [
    ['cross', 7, 1900],
    ['f2l', 41, 1100],
    ['pll', 15, 950],
  ],
};
const EXPERT_PRACTICES: Pick<Practice, 'puzzle' | 'event'>[] = [
  { puzzle: '333', event: '333' },
  { puzzle: '333', event: '333oh' },
  { puzzle: '222', event: '222' },
];
const FACES: Partial<Record<Puzzle, string>> = { '333': 'URFDLB', '222': 'URF' };
const DAY = 24 * 60 * 60 * 1000;
const COLOURS = ['blue', 'orange', 'green', 'yellow'] as const;

// The same history each time for a profile, only the dates follow today.
export function demoData(profile: DemoProfile, name: string, now: number): DemoData {
  const random = seeded(DEMO_PROFILES.indexOf(profile) + 1);
  const dated = (id: string, createdAt: number) => ({
    id: `${DEMO_PREFIX}${id}`,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
  });
  const start = now - (profile === 'expert' ? EXPERT_DAYS + 1 : 365) * DAY;
  const practices = profile === 'expert' ? EXPERT_PRACTICES : PRACTICES[profile];
  const puzzles = [...new Set(practices.map(({ puzzle }) => puzzle))];
  const cubes = puzzles.map((puzzle, index) => ({
    ...dated(`cube-${puzzle}`, start),
    name,
    puzzle,
    smart: false,
    colours: null,
    icon: null,
    // After the user's own.
    order: 1000 + index,
  }));
  const sessions = practices.map(({ puzzle, event }, index) => ({
    ...dated(`session-${event}`, start),
    cubeId: `${DEMO_PREFIX}cube-${puzzle}`,
    event,
    name: null,
    colour: COLOURS[index],
    order: 1000 + index,
  }));
  const solves = timed(profile, now, random).map(
    ({ puzzle, event, createdAt, timeMs, penalty }, index): Solve => ({
      ...dated(`solve-${event}-${index}`, createdAt),
      cubeId: `${DEMO_PREFIX}cube-${puzzle}`,
      event,
      sessionId: `${DEMO_PREFIX}session-${event}`,
      scramble: scramble(puzzle, random),
      timeMs,
      penalty,
      source: 'manual',
      moves: null,
    }),
  );
  if (profile === 'expert') {
    const drills = expertDrills(now, random).map(({ createdAt, ...drill }, index): Drill => ({
      ...dated(`drill-${index}`, createdAt),
      ...drill,
    }));

    return { cubes, sessions, solves, drills };
  }
  const drills = TRAINING[profile].flatMap(([setId, known, average]) =>
    (CASES[setId] ?? []).slice(0, known).flatMap((caseId, index) => {
      // The first learnt have the most reviews behind them.
      const reviews = Math.max(1, Math.round((1 - index / known) * 5));

      return Array.from({ length: reviews }, (_, review): Drill => {
        const timeMs = average * (0.75 + random() * 0.4) * (1 - review * 0.05);

        return {
          ...dated(`drill-${setId}-${caseId}-${review}`, now - (reviews - review) * 2 * DAY),
          caseId,
          setId,
          recognitionMs: Math.round(timeMs * 0.35),
          executionMs: Math.round(timeMs * 0.65),
          failed: random() < 0.05,
        };
      });
    }),
  );

  return { cubes, sessions, solves, drills };
}

type Timed = Pick<Solve, 'event' | 'createdAt' | 'timeMs' | 'penalty'> & { puzzle: Puzzle };

function timed(profile: DemoProfile, now: number, random: () => number): Timed[] {
  if (profile === 'expert') {
    return EXPERT_PRACTICES.flatMap(({ puzzle, event }) =>
      expertSolves(event, now, random).map((solve) => ({ ...solve, puzzle, event })),
    );
  }
  const start = now - 365 * DAY;

  return PRACTICES[profile].flatMap(({ puzzle, event, solves: count, from, to }) =>
    Array.from({ length: count }, (_, index) => {
      const part = (index + 1) / count;
      // Fast gains first, then slower ones, with a few bad solves.
      const average = to + (from - to) * (1 - part) ** 2;
      const luck = 1 + (random() + random() + random() - 1.5) * 0.22 + (random() < 0.04 ? 0.35 : 0);

      return {
        puzzle,
        event,
        createdAt: Math.round(start + part * (now - start) - DAY / 24),
        timeMs: Math.round(average * luck * 1000),
        penalty: penalty(random()),
      };
    }),
  );
}

function penalty(chance: number): Penalty {
  return chance < 0.01 ? 'DNF' : chance < 0.03 ? '+2' : 'none';
}

function scramble(puzzle: Puzzle, random: () => number): Solve['scramble'] {
  const faces = FACES[puzzle];
  if (faces === undefined) {
    return null;
  }
  const moves: string[] = [];
  let last = '';
  while (moves.length < (puzzle === '222' ? 9 : 20)) {
    const face = faces[Math.floor(random() * faces.length)];
    if (face !== last) {
      moves.push(face + ['', '2', "'"][Math.floor(random() * 3)]);
      last = face;
    }
  }

  return { moves: moves.join(' '), source: 'generated' };
}

// Park and Miller's generator: Math.random takes no seed.
function seeded(seed: number): () => number {
  let state = seed * 7919;

  return () => {
    state = (state * 48_271) % 2_147_483_647;

    return state / 2_147_483_647;
  };
}
