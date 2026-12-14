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

export type Face = 'U' | 'L' | 'F' | 'R' | 'B' | 'D';

// Hex colours, '#rrggbb'.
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
  // Null for the session the app creates: shown as "Default", in the user's language.
  name: string | null;
  colour: StickerColour;
}
