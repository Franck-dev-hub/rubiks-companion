import { faceletPattern, remainingPattern } from './cube-pattern';
import { SOLVED_FACELETS, turn } from './facelets';

const turned = (alg: string): string => alg.split(' ').reduce(turn, SOLVED_FACELETS);

describe('cube patterns', () => {
  it('reads the stickers as the pieces cubing.js would place', async () => {
    const { cube3x3x3 } = await import('cubing/puzzles');
    const solved = (await cube3x3x3.kpuzzle()).defaultPattern();

    for (const alg of [
      'R',
      'U',
      'F',
      'D',
      'L',
      'B',
      "R U R' U'",
      "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    ]) {
      expect((await faceletPattern(turned(alg))).isIdentical(solved.applyAlg(alg))).toBe(true);
    }
  });

  it('leaves to solve only the way to the scramble', async () => {
    const { cube3x3x3 } = await import('cubing/puzzles');
    const solved = (await cube3x3x3.kpuzzle()).defaultPattern();

    const remaining = await remainingPattern(turned("R U'"), "R U' F2 D");

    expect(remaining.applyAlg('F2 D').isIdentical(solved)).toBe(true);
  });
});
