export type Penalty = 'none' | '+2' | 'DNF';

export type TimingSource = 'manual' | 'smart-cube';

export interface Solve {
  // UUIDv7: generated on the device, sorts by creation time, readable by the API later.
  id: string;
  sessionId: string;
  scramble: string;
  // Raw duration from the timer, before any penalty.
  timeMs: number;
  penalty: Penalty;
  source: TimingSource;
  // Recorded by a smart cube only.
  moves: string[] | null;
  createdAt: number;
  updatedAt: number;
  // A tombstone, never a real delete, so a later sync can spread the deletion.
  deletedAt: number | null;
}

export const DEFAULT_SESSION_ID = 'default';
