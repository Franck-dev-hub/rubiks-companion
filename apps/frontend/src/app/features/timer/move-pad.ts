import { Puzzle } from '../../shared/cubes/events';

// How deep a face move on a big cube turns: the face alone, two layers (Rw), or three (3Rw).
export type Layer = 'outer' | 'wide' | 'wide3';

export interface MovePad {
  readonly columns: number;
  readonly layers: readonly Layer[];
  readonly rows: readonly (readonly string[])[];
}

function grid(faces: readonly string[], turns: readonly string[]): string[][] {
  return turns.map((turn) => faces.map((face) => face + turn));
}

const CUBE = grid(['R', 'L', 'U', 'D', 'F', 'B'], ['', "'", '2']);
const TIPS = ['R', 'L', 'U', 'B'];

const PADS: Partial<Record<Puzzle, MovePad>> = {
  '222': { columns: 6, layers: [], rows: CUBE },
  '333': { columns: 6, layers: [], rows: CUBE },
  '444': { columns: 6, layers: ['outer', 'wide'], rows: CUBE },
  '555': { columns: 6, layers: ['outer', 'wide'], rows: CUBE },
  '666': { columns: 6, layers: ['outer', 'wide', 'wide3'], rows: CUBE },
  '777': { columns: 6, layers: ['outer', 'wide', 'wide3'], rows: CUBE },
  pyram: {
    columns: 4,
    layers: [],
    rows: [
      ...grid(TIPS, ['', "'"]),
      ...grid(
        TIPS.map((tip) => tip.toLowerCase()),
        ['', "'"],
      ),
    ],
  },
  skewb: { columns: 4, layers: [], rows: grid(TIPS, ['', "'"]) },
  minx: {
    columns: 4,
    layers: [],
    rows: [
      ['R++', 'R--', 'D++', 'D--'],
      ['U', "U'"],
    ],
  },
};

// Square-1 and clock scrambles are pairs and pin settings, quicker to type than to tap.
export function movePadOf(puzzle: Puzzle): MovePad | null {
  return PADS[puzzle] ?? null;
}

export function onLayer(move: string, layer: Layer): string {
  const wide = move[0] + 'w' + move.slice(1);
  switch (layer) {
    case 'outer':
      return move;
    case 'wide':
      return wide;
    case 'wide3':
      return '3' + wide;
  }
}

export function withMove(scramble: string, move: string): string {
  return [...scramble.trim().split(/\s+/).filter(Boolean), move].join(' ');
}

export function withoutLastMove(scramble: string): string {
  return scramble.trim().split(/\s+/).slice(0, -1).join(' ');
}
