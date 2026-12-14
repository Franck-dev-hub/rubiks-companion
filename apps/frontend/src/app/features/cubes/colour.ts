import { Face, FaceColours, StickerColour } from './cube';
import { Puzzle } from './events';

export const FACES: readonly Face[] = ['U', 'L', 'F', 'R', 'B', 'D'];

// The WCA colour scheme, white on top and green in front.
export const STANDARD_STICKERS: Record<Face, StickerColour> = {
  U: 'white',
  L: 'orange',
  F: 'green',
  R: 'red',
  B: 'blue',
  D: 'yellow',
};

// The light theme's stickers, stored once a cube leaves the theme's own colours.
export const STICKER_HEX: Record<StickerColour, string> = {
  white: '#ffffff',
  yellow: '#f2c230',
  red: '#d0343b',
  orange: '#f07a1a',
  blue: '#2361d1',
  green: '#16a05a',
};

export const PALETTE: readonly { name: string; hex: string }[] = [
  ...Object.entries(STICKER_HEX).map(([name, hex]) => ({ name, hex })),
  { name: 'pink', hex: '#e86ba8' },
  { name: 'purple', hex: '#7a4fd0' },
];

export function standardColours(): FaceColours {
  return Object.fromEntries(
    FACES.map((face) => [face, STICKER_HEX[STANDARD_STICKERS[face]]]),
  ) as FaceColours;
}

// Faces named U L F R B D exist only on the cubes.
export function hasFaces(puzzle: Puzzle): boolean {
  return ['222', '333', '444', '555', '666', '777'].includes(puzzle);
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
