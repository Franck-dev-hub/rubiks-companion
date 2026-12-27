import { InjectionToken } from '@angular/core';
import type { KPattern } from 'cubing/kpuzzle';
import { SOLVED_FACELETS } from './facelets';

// cubing.js's piece slots in its own order, each sticker as a Kociemba facelet index.
const EDGE_SLOTS = [
  [7, 19],
  [5, 10],
  [1, 46],
  [3, 37],
  [28, 25],
  [32, 16],
  [34, 52],
  [30, 43],
  [23, 12],
  [21, 41],
  [48, 14],
  [50, 39],
];
const CORNER_SLOTS = [
  [8, 20, 9],
  [2, 11, 45],
  [0, 47, 36],
  [6, 38, 18],
  [29, 15, 26],
  [27, 24, 44],
  [33, 42, 53],
  [35, 51, 17],
];

// cubing.js's order of the centres, as faces.
const CENTRES = 'ULFRBD';

function orbit(facelets: string, slots: number[][]): { pieces: number[]; orientation: number[] } {
  const homes = slots.map((stickers) => stickers.map((index) => SOLVED_FACELETS[index]));
  const pieces: number[] = [];
  const orientation: number[] = [];
  for (const stickers of slots) {
    const seen = stickers.map((index) => facelets[index]);
    const piece = homes.findIndex(
      (home) => [...home].sort().join('') === [...seen].sort().join(''),
    );
    if (piece === -1) {
      throw new Error(`No piece shows ${seen.join('')}`);
    }
    // cubing.js counts the twist the other way round from where the piece's first sticker lies.
    const twist = seen.indexOf(homes[piece][0]);
    pieces.push(piece);
    orientation.push((stickers.length - twist) % stickers.length);
  }

  return { pieces, orientation };
}

export async function faceletPattern(facelets: string): Promise<KPattern> {
  const [{ cube3x3x3 }, { KPattern }] = await Promise.all([
    import('cubing/puzzles'),
    import('cubing/kpuzzle'),
  ]);
  const kpuzzle = await cube3x3x3.kpuzzle();

  return new KPattern(kpuzzle, {
    ...kpuzzle.defaultPattern().patternData,
    EDGES: orbit(facelets, EDGE_SLOTS),
    CORNERS: orbit(facelets, CORNER_SLOTS),
  });
}

// The cube as the scramble leaves it, wide turns and rotations included: blindfolded scrambles have them.
export async function scrambledFacelets(scramble: string): Promise<string> {
  const [{ cube3x3x3 }, { Alg }] = await Promise.all([
    import('cubing/puzzles'),
    import('cubing/alg'),
  ]);
  const kpuzzle = await cube3x3x3.kpuzzle();
  const { patternData } = kpuzzle.defaultPattern().applyAlg(Alg.fromString(scramble));
  const facelets = [...SOLVED_FACELETS];
  for (const [name, slots] of [
    ['EDGES', EDGE_SLOTS],
    ['CORNERS', CORNER_SLOTS],
  ] as const) {
    const { pieces, orientation } = patternData[name];
    slots.forEach((stickers, slot) =>
      stickers.forEach((index, side) => {
        const home = slots[pieces[slot]];
        facelets[index] = SOLVED_FACELETS[home[(side + orientation[slot]) % home.length]];
      }),
    );
  }
  patternData['CENTERS'].pieces.forEach((piece, slot) => {
    facelets[SOLVED_FACELETS.indexOf(CENTRES[slot]) + 4] = CENTRES[piece];
  });

  return facelets.join('');
}

// The state whose solution is the way from the cube as it is to the cube as the scramble leaves it.
export async function remainingPattern(facelets: string, scramble: string): Promise<KPattern> {
  const current = (await faceletPattern(facelets)).experimentalToTransformation();
  if (current === null) {
    throw new Error('Cube state with no transformation');
  }
  const { Alg } = await import('cubing/alg');

  return current.kpuzzle
    .defaultPattern()
    .applyAlg(Alg.fromString(scramble).invert())
    .applyTransformation(current);
}

// The fewest moves from the cube's state to the scramble's, or to solved when there is none.
export type CubeSolver = (facelets: string, scramble?: string) => Promise<string[]>;

export const CUBE_SOLVER = new InjectionToken<CubeSolver>('CubeSolver', {
  providedIn: 'root',
  factory:
    () =>
    async (facelets, scramble = '') => {
      const [pattern, { experimentalSolve3x3x3IgnoringCenters, setSearchDebug }] =
        await Promise.all([remainingPattern(facelets, scramble), import('cubing/search')]);
      setSearchDebug({ logPerf: false, prioritizeEsbuildWorkaroundForWorkerInstantiation: true });
      const solution = (await experimentalSolve3x3x3IgnoringCenters(pattern)).toString();

      return solution === '' ? [] : solution.split(' ');
    },
});
