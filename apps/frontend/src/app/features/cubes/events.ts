export type Puzzle =
  '222' | '333' | '444' | '555' | '666' | '777' | 'pyram' | 'minx' | 'skewb' | 'sq1' | 'clock';

// WCA event ids, as cubing.js names them. Fewest moves and multi-blind are not timed results.
export type EventId =
  | '222'
  | '333'
  | '444'
  | '555'
  | '666'
  | '777'
  | '333oh'
  | '333bf'
  | '444bf'
  | '555bf'
  | 'pyram'
  | 'minx'
  | 'skewb'
  | 'sq1'
  | 'clock';

export type RankingAverage = 'ao5' | 'mo3';

export interface WcaEvent {
  id: EventId;
  puzzle: Puzzle;
  // WCA Regulations 9b: the average an event is ranked on.
  average: RankingAverage;
}

export const EVENTS: readonly WcaEvent[] = [
  { id: '333', puzzle: '333', average: 'ao5' },
  { id: '333oh', puzzle: '333', average: 'ao5' },
  { id: '333bf', puzzle: '333', average: 'ao5' },
  { id: '222', puzzle: '222', average: 'ao5' },
  { id: '444', puzzle: '444', average: 'ao5' },
  { id: '444bf', puzzle: '444', average: 'mo3' },
  { id: '555', puzzle: '555', average: 'ao5' },
  { id: '555bf', puzzle: '555', average: 'mo3' },
  { id: '666', puzzle: '666', average: 'mo3' },
  { id: '777', puzzle: '777', average: 'mo3' },
  { id: 'pyram', puzzle: 'pyram', average: 'ao5' },
  { id: 'minx', puzzle: 'minx', average: 'ao5' },
  { id: 'skewb', puzzle: 'skewb', average: 'ao5' },
  { id: 'sq1', puzzle: 'sq1', average: 'ao5' },
  { id: 'clock', puzzle: 'clock', average: 'ao5' },
];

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
