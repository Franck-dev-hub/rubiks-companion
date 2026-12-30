import { EventId } from '../cubes/events';

export type Penalty = 'none' | '+2' | 'DNF';

// Manual: the app's timer, by key or touch. Typed: measured elsewhere.
export type TimingSource = 'manual' | 'smart-cube' | 'typed';

export type ScrambleSource = 'generated' | 'typed';

export interface SolveScramble {
  moves: string;
  source: ScrambleSource;
}

// A move of the solve, timed from the start of the timer in whole milliseconds.
export interface SolveMove {
  move: string;
  atMs: number;
}

export interface Solve {
  // UUIDv7: generated on the device, sorts by creation time, readable by the API later.
  id: string;
  // Cube and event never change: a solve moves only between sessions of the same pair.
  cubeId: string;
  event: EventId;
  sessionId: string;
  // Null when the user times without a scramble.
  scramble: SolveScramble | null;
  // Raw duration from the timer, before any penalty.
  timeMs: number;
  penalty: Penalty;
  source: TimingSource;
  // Null without a smart cube connected in a 3x3x3 event, and for every solve recorded before the moves were kept.
  moves: SolveMove[] | null;
  createdAt: number;
  updatedAt: number;
  // A tombstone, never a real delete, so a later sync can spread the deletion.
  deletedAt: number | null;
}
