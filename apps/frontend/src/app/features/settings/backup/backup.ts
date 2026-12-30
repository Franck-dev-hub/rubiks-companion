import { ALGORITHM_SET_IDS } from '../../../core/drill';
import { Records } from '../../../core/local-store';
import { STICKER_COLOURS } from '../../../shared/cubes/cube';
import { EVENTS, PUZZLES } from '../../../shared/cubes/events';
import { SOLVING_METHODS } from '../../../shared/training/solving-method';

export type Backup = { [S in keyof Records]: Records[S][] };

// The cubes first: a write cut short leaves no solve without its cube.
export const BACKUP_STORES = [
  'cubes',
  'sessions',
  'solves',
  'drills',
  'caseNotes',
  'caseStates',
] as const satisfies readonly (keyof Records)[];

const APP = 'rubiks-companion';
// Bump when a record changes shape, and read the older ones.
const VERSION = 1;

type Fields = Record<string, unknown>;
type Check = (value: unknown) => boolean;

const text: Check = (value) => typeof value === 'string';
const number: Check = (value) => Number.isFinite(value);
const flag: Check = (value) => typeof value === 'boolean';
const oneOf =
  (values: readonly unknown[]): Check =>
  (value) =>
    values.includes(value);
const orNull =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);
const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);
const listOf =
  (check: Check): Check =>
  (value) =>
    Array.isArray(value) && value.every(check);
const shaped =
  (checks: Record<string, Check>): Check =>
  (value) =>
    isFields(value) && Object.entries(checks).every(([key, check]) => check(value[key]));
const colour: Check = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const colours: Check = (value) => isFields(value) && Object.values(value).every(colour);
const event = oneOf(EVENTS.map(({ id }) => id));
// Missing from the backups made before the methods.
const method = optional(oneOf(SOLVING_METHODS));

const SYNCED = { id: text, createdAt: number, updatedAt: number, deletedAt: oneOf([null]) };
const CHECKS: Record<keyof Records, Check> = {
  cubes: shaped({
    ...SYNCED,
    name: orNull(text),
    puzzle: oneOf(PUZZLES),
    smart: flag,
    colours: orNull(colours),
    icon: orNull(listOf(colour)),
    order: number,
  }),
  sessions: shaped({
    ...SYNCED,
    cubeId: text,
    event,
    name: orNull(text),
    colour: oneOf(STICKER_COLOURS),
    method,
    order: number,
  }),
  solves: shaped({
    ...SYNCED,
    cubeId: text,
    event,
    sessionId: text,
    scramble: orNull(shaped({ moves: text, source: oneOf(['generated', 'typed']) })),
    timeMs: number,
    penalty: oneOf(['none', '+2', 'DNF']),
    source: oneOf(['manual', 'smart-cube', 'typed']),
    moves: orNull(listOf(shaped({ move: text, atMs: number }))),
  }),
  drills: shaped({
    ...SYNCED,
    caseId: text,
    setId: oneOf(ALGORITHM_SET_IDS),
    recognitionMs: number,
    executionMs: number,
    failed: flag,
  }),
  caseNotes: shaped({ ...SYNCED, text }),
  caseStates: shaped({ ...SYNCED, state: oneOf(['new', 'learning', 'known']) }),
};

export function writeBackup(data: Backup, now: number): string {
  return JSON.stringify({
    app: APP,
    version: VERSION,
    savedAt: new Date(now).toISOString(),
    ...data,
  });
}

// Null for any other file, or a damaged one: nothing of it is kept.
export function readBackup(content: string): Backup | null {
  let file: unknown;
  try {
    file = JSON.parse(content);
  } catch {
    return null;
  }
  if (!isFields(file) || file['app'] !== APP || file['version'] !== VERSION) {
    return null;
  }
  const fields = file;
  const whole = BACKUP_STORES.every((store) => listOf(CHECKS[store])(fields[store]));

  return whole ? (fields as unknown as Backup) : null;
}

interface Dated {
  id: string;
  updatedAt: number;
  deletedAt: number | null;
}

// What the file changes here: the newest copy wins, and what was deleted since comes back.
export function toRestore<T extends Dated>(saved: readonly T[], here: readonly T[], now: number) {
  const current = new Map(here.map((each) => [each.id, each]));

  return saved.flatMap((each) => {
    const mine = current.get(each.id);
    if (mine === undefined) {
      return [each];
    }
    if (mine.deletedAt !== null) {
      // Dated today, or a later sync would delete it again.
      return [{ ...each, updatedAt: now }];
    }

    return each.updatedAt > mine.updatedAt ? [each] : [];
  });
}

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
