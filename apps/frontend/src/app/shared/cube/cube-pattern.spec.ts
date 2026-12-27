import { faceletPattern, remainingPattern, scrambledFacelets } from './cube-pattern';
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

  it('shows the stickers as the scramble leaves them', async () => {
    for (const alg of ['R', 'U', 'F', 'D', 'L', 'B', "F R U' R' U' R U R' F' D2 B L'"]) {
      expect(await scrambledFacelets(alg)).toBe(turned(alg));
    }
  });

  it('turns the centres with a rotation or a wide turn', async () => {
    const centres = async (alg: string) => {
      const facelets = await scrambledFacelets(alg);

      return [4, 13, 22, 31, 40, 49].map((index) => facelets[index]).join('');
    };

    // Read as U, R, F, D, L, B.
    expect(await centres('x')).toBe('FRDBLU');
    expect(await centres('y')).toBe('UBRDFL');
    expect(await centres('z')).toBe('LUFRDB');
    expect(await scrambledFacelets('Rw')).toBe(await scrambledFacelets('L x'));
  });
});
