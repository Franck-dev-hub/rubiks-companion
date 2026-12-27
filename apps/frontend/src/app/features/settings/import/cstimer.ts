import { EventId } from '../../../shared/cubes/events';
import { Penalty } from '../../../shared/solves/solve';

export interface CsTimerSolve {
  timeMs: number;
  penalty: Penalty;
  scramble: string;
  // Unix milliseconds.
  date: number;
}

export interface CsTimerSession {
  name: string;
  // Null for a trainer, such as PLL or OLL, which no WCA event matches.
  event: EventId | null;
  solves: CsTimerSolve[];
}

// csTimer's scramble types of the WCA events: the 3x3x3 has none.
const EVENTS: Record<string, EventId> = {
  '333': '333',
  '222so': '222',
  '444wca': '444',
  '555wca': '555',
  '666wca': '666',
  '777wca': '777',
  pyrso: 'pyram',
  mgmp: 'minx',
  skbso: 'skewb',
  sqrs: 'sq1',
  clkwca: 'clock',
  '333ni': '333bf',
};

interface SessionData {
  name?: unknown;
  opt?: { scrType?: unknown };
}

// The sessions of a csTimer export that hold solves, in csTimer's order, or null for any other file.
export function parseCsTimer(text: string): CsTimerSession[] | null {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(file) || !isObject(file['properties'])) {
    return null;
  }

  let sessionData = file['properties']['sessionData'];
  // csTimer writes it as an object or as the same object in a JSON string.
  if (typeof sessionData === 'string') {
    try {
      sessionData = JSON.parse(sessionData);
    } catch {
      return null;
    }
  }
  if (!isObject(sessionData)) {
    return null;
  }

  return Object.keys(sessionData)
    .filter((key) => /^\d+$/.test(key))
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => {
      const data = sessionData[key] as SessionData;
      const type = data.opt?.scrType ?? '333';

      return {
        name: typeof data.name === 'string' && data.name.trim() !== '' ? data.name.trim() : key,
        event: typeof type === 'string' ? (EVENTS[type] ?? null) : null,
        solves: solvesOf(file[`session${key}`]),
      };
    })
    .filter((session) => session.solves.length > 0);
}

// Each solve is [[penalty, time], scramble, comment, date]: a row of another shape is skipped.
function solvesOf(rows: unknown): CsTimerSolve[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows.flatMap((row): CsTimerSolve[] => {
    if (!Array.isArray(row) || !Array.isArray(row[0])) {
      return [];
    }
    const [[penalty, time], scramble, , date] = row as [unknown[], unknown, unknown, unknown];
    if (typeof penalty !== 'number' || typeof time !== 'number' || typeof date !== 'number') {
      return [];
    }

    return [
      {
        timeMs: time,
        penalty: penalty === -1 ? 'DNF' : penalty > 0 ? '+2' : 'none',
        scramble: typeof scramble === 'string' ? scramble : '',
        date: date * 1000,
      },
    ];
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
