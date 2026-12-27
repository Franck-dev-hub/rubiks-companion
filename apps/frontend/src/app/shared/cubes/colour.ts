import { CubeFace, Face, FaceColours, StickerColour } from './cube';
import { Puzzle } from './events';

// The sticker shades the themes define, the session colours first.
export type StickerTone = StickerColour | 'pink' | 'purple' | 'cream' | 'sky' | 'lime' | 'grey';

export const CUBE_FACES: readonly CubeFace[] = ['U', 'L', 'F', 'R', 'B', 'D'];

// The light theme's stickers, stored once a cube leaves the theme's own colours.
export const STICKER_HEX: Record<StickerTone, string> = {
  white: '#ffffff',
  yellow: '#f2c230',
  red: '#d0343b',
  orange: '#f07a1a',
  blue: '#2361d1',
  green: '#16a05a',
  pink: '#e86ba8',
  purple: '#7a4fd0',
  cream: '#e8d0a0',
  sky: '#4aa8f0',
  lime: '#8cd32a',
  grey: '#8a929c',
};

export const PALETTE: readonly { name: StickerTone; hex: string }[] = Object.entries(
  STICKER_HEX,
).map(([name, hex]) => ({ name: name as StickerTone, hex }));

// The WCA colour scheme, white on top and green in front.
const CUBE_SCHEME: Record<CubeFace, StickerTone> = {
  U: 'white',
  L: 'orange',
  F: 'green',
  R: 'red',
  B: 'blue',
  D: 'yellow',
};

// Each puzzle's faces and their standard stickers, in the order cubing.js draws them.
const SCHEMES: Record<'cube' | 'pyram' | 'minx' | 'clock', Record<Face, StickerTone>> = {
  cube: CUBE_SCHEME,
  pyram: { F: 'green', L: 'red', R: 'blue', D: 'yellow' },
  minx: {
    U: 'white',
    F: 'green',
    L: 'purple',
    BL: 'yellow',
    BR: 'blue',
    R: 'red',
    C: 'cream',
    A: 'sky',
    I: 'orange',
    E: 'lime',
    BF: 'pink',
    D: 'grey',
  },
  clock: { F: 'blue', B: 'sky' },
};

function schemeOf(puzzle: Puzzle): Record<Face, StickerTone> {
  return puzzle === 'pyram' || puzzle === 'minx' || puzzle === 'clock'
    ? SCHEMES[puzzle]
    : SCHEMES.cube;
}

export function facesOf(puzzle: Puzzle): Face[] {
  return Object.keys(schemeOf(puzzle));
}

// The NxN cubes, skewb and square-1 share the cube's six faces, laid out as a cross.
export function isCubeShaped(puzzle: Puzzle): boolean {
  return schemeOf(puzzle) === SCHEMES.cube;
}

export function standardTone(puzzle: Puzzle, face: Face): StickerTone {
  return schemeOf(puzzle)[face];
}

// A face's own colour, else the theme's sticker, so a default cube follows light and dark.
export function faceFill(puzzle: Puzzle, colours: FaceColours | null, face: Face): string {
  return colours?.[face] ?? `var(--sticker-${standardTone(puzzle, face)})`;
}

export function standardColours(puzzle: Puzzle): FaceColours {
  return Object.fromEntries(
    Object.entries(schemeOf(puzzle)).map(([face, tone]) => [face, STICKER_HEX[tone]]),
  );
}

// How a face is named: cube notation where it exists, else its side or its number.
export function faceLabel(puzzle: Puzzle, face: Face): { key: string; params: object } {
  if (puzzle === 'minx') {
    return { key: 'faces.numbered', params: { number: facesOf(puzzle).indexOf(face) + 1 } };
  }
  if (puzzle === 'clock') {
    return { key: face === 'F' ? 'faces.clockFront' : 'faces.clockBack', params: {} };
  }

  return { key: `faces.${face}`, params: {} };
}

// Typed colours are kept only as '#rrggbb': the text never reaches a style unchecked.
export function parseColour(text: string): string | null {
  const value = text.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(value)) {
    return value;
  }

  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(value);
  if (rgb === null) {
    return null;
  }

  const channels = rgb.slice(1).map(Number);
  if (channels.some((channel) => channel > 255)) {
    return null;
  }

  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}
