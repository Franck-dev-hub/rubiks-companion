import { SolvingMethod } from '../training/solving-method';
import { EventId, Puzzle } from './events';

export type StickerColour = 'white' | 'yellow' | 'red' | 'orange' | 'blue' | 'green';

export const STICKER_COLOURS: readonly StickerColour[] = [
  'blue',
  'yellow',
  'green',
  'orange',
  'red',
  'white',
];

// Of a cube or a session.
export const NAME_MAX_LENGTH = 40;

// The six faces of the cube-shaped puzzles, in cube notation.
export type CubeFace = 'U' | 'L' | 'F' | 'R' | 'B' | 'D';

// A face of any puzzle, by the key its puzzle lists it under.
export type Face = string;

// Hex colours, '#rrggbb', by face key: a 3x3x3 stored before the other puzzles had faces loads as is.
export type FaceColours = Record<Face, string>;

// Same sync shape as a solve: UUIDv7 id, update date and tombstone.
interface Synced {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

// Lists show cubes and sessions by this, the user's own order.
interface Ordered {
  order: number;
}

export interface Cube extends Synced, Ordered {
  // Null for the cube the app creates: shown as the puzzle name, in the user's language.
  name: string | null;
  puzzle: Puzzle;
  smart: boolean;
  // Null keeps the standard colours of the theme, so a default cube follows light and dark.
  colours: FaceColours | null;
  // The 9 squares of its icon, row by row: null shows its front face.
  icon: string[] | null;
}

export interface Session extends Synced, Ordered {
  cubeId: string;
  event: EventId;
  // Null for the session the app creates: shown as "Session 1", in the user's language.
  name: string | null;
  colour: StickerColour;
  // Absent, its solves follow the user's own method.
  method?: SolvingMethod;
}
