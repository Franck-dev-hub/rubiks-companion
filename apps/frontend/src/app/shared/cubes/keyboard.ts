import { CubeFace } from './cube';
import { CUBE_FACES } from './colour';

// The index an arrow, Home or End key reaches in a grid read left to right, or null for any other key.
export function gridMove(
  key: string,
  index: number,
  count: number,
  columns: number,
): number | null {
  switch (key) {
    case 'ArrowLeft':
      return (index - 1 + count) % count;
    case 'ArrowRight':
      return (index + 1) % count;
    case 'ArrowUp':
      return index - columns >= 0 ? index - columns : index;
    case 'ArrowDown':
      return index + columns < count ? index + columns : index;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

// Columns of a puzzle's icon: an NxN cube is a square grid, any other shape is read as one line.
export function iconColumns(count: number): number {
  const side = Math.sqrt(count);

  return Number.isInteger(side) ? side : 1;
}

// Arrows turn around the cube from a face to the one beside it, as on the cube in hand.
const NEIGHBOURS: Record<CubeFace, Record<string, CubeFace>> = {
  F: { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' },
  U: { ArrowUp: 'B', ArrowDown: 'F', ArrowLeft: 'L', ArrowRight: 'R' },
  D: { ArrowUp: 'F', ArrowDown: 'B', ArrowLeft: 'L', ArrowRight: 'R' },
  L: { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'B', ArrowRight: 'F' },
  R: { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'F', ArrowRight: 'B' },
  B: { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'R', ArrowRight: 'L' },
};

// The face a key picks: its letter in cube notation, or an arrow from the current face.
export function faceForKey(key: string, current: CubeFace): CubeFace | null {
  const letter = key.toUpperCase();
  if (key.length === 1 && (CUBE_FACES as readonly string[]).includes(letter)) {
    return letter as CubeFace;
  }

  return NEIGHBOURS[current][key] ?? null;
}

// Keys 1 to 9 pick the swatch at that place.
export function digitIndex(key: string): number | null {
  return /^[1-9]$/.test(key) ? Number(key) - 1 : null;
}
