import { InjectionToken } from '@angular/core';
import { Puzzle } from '../cubes/events';

export type ScrambleCheck = { valid: true; moves: string } | { valid: false };

export type ScrambleChecker = (puzzle: Puzzle, text: string) => Promise<ScrambleCheck>;

// cubing.js names, for its puzzle definitions.
export const CUBING_PUZZLES: Record<Puzzle, string> = {
  '222': '2x2x2',
  '333': '3x3x3',
  '444': '4x4x4',
  '555': '5x5x5',
  '666': '6x6x6',
  '777': '7x7x7',
  pyram: 'pyraminx',
  minx: 'megaminx',
  skewb: 'skewb',
  sq1: 'square1',
  clock: 'clock',
};

// Parsed by cubing.js against the puzzle's own moves: only real notation is stored, never raw text.
export const SCRAMBLE_CHECKER = new InjectionToken<ScrambleChecker>('ScrambleChecker', {
  providedIn: 'root',
  factory: () => checkScramble,
});

export async function checkScramble(puzzle: Puzzle, text: string): Promise<ScrambleCheck> {
  const [{ Alg }, { puzzles }] = await Promise.all([
    import('cubing/alg'),
    import('cubing/puzzles'),
  ]);

  try {
    const alg = Alg.fromString(text);
    const kpuzzle = await puzzles[CUBING_PUZZLES[puzzle]].kpuzzle();
    kpuzzle.algToTransformation(alg);
    const moves = alg.toString();

    return moves === '' ? { valid: false } : { valid: true, moves };
  } catch {
    return { valid: false };
  }
}

// The same check for many scrambles of one puzzle, its definition loaded once: null for an invalid one.
export async function checkScrambles(puzzle: Puzzle, texts: string[]): Promise<(string | null)[]> {
  const [{ Alg }, { puzzles }] = await Promise.all([
    import('cubing/alg'),
    import('cubing/puzzles'),
  ]);
  const kpuzzle = await puzzles[CUBING_PUZZLES[puzzle]].kpuzzle();

  return texts.map((text) => {
    try {
      const alg = Alg.fromString(text);
      kpuzzle.algToTransformation(alg);
      const moves = alg.toString();

      return moves === '' ? null : moves;
    } catch {
      return null;
    }
  });
}
