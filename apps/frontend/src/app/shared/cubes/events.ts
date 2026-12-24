export type Puzzle =
  '222' | '333' | '444' | '555' | '666' | '777' | 'pyram' | 'minx' | 'skewb' | 'sq1' | 'clock';

export type EventKind = 'standard' | 'oh' | 'bf';

// Every puzzle solved normally, one-handed or blindfolded: the WCA holds only some of them.
export type EventId = Puzzle | `${Puzzle}oh` | `${Puzzle}bf`;

export type RankingAverage = 'ao5' | 'mo3';

export interface WcaEvent {
  id: EventId;
  puzzle: Puzzle;
  kind: EventKind;
  // WCA Regulations 9b for an official event: the average it is ranked on.
  average: RankingAverage;
  official: boolean;
  // cubing.js draws scrambles only for official events: the others take their puzzle's.
  scrambleEvent: EventId;
}

// Fewest moves and multi-blind are left out: they are not timed results.
const OFFICIAL: Partial<Record<EventId, RankingAverage>> = {
  '333': 'ao5',
  '333oh': 'ao5',
  '333bf': 'ao5',
  '222': 'ao5',
  '444': 'ao5',
  '444bf': 'mo3',
  '555': 'ao5',
  '555bf': 'mo3',
  '666': 'mo3',
  '777': 'mo3',
  pyram: 'ao5',
  minx: 'ao5',
  skewb: 'ao5',
  sq1: 'ao5',
  clock: 'ao5',
};

const SUFFIX: Record<EventKind, '' | 'oh' | 'bf'> = { standard: '', oh: 'oh', bf: 'bf' };

export const PUZZLES: readonly Puzzle[] = [
  '222',
  '333',
  '444',
  '555',
  '666',
  '777',
  'pyram',
  'minx',
  'skewb',
  'sq1',
  'clock',
];

// An unofficial event is ranked like its puzzle solved normally, or on a mean of 3 blindfolded.
export const EVENTS: readonly WcaEvent[] = PUZZLES.flatMap((puzzle) =>
  (['standard', 'oh', 'bf'] as const).map((kind): WcaEvent => {
    const id = `${puzzle}${SUFFIX[kind]}` as EventId;
    const official = OFFICIAL[id];

    return {
      id,
      puzzle,
      kind,
      average: official ?? (kind === 'bf' ? 'mo3' : (OFFICIAL[puzzle] ?? 'ao5')),
      official: official !== undefined,
      scrambleEvent: official === undefined ? puzzle : id,
    };
  }),
);

export function eventsOf(puzzle: Puzzle): WcaEvent[] {
  return EVENTS.filter((event) => event.puzzle === puzzle);
}

export function eventById(id: EventId): WcaEvent {
  return EVENTS.find((event) => event.id === id) as WcaEvent;
}

// The event a new cube starts on: the puzzle solved normally.
export function mainEventOf(puzzle: Puzzle): EventId {
  return eventsOf(puzzle)[0].id;
}
