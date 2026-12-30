import { Alg } from 'cubing/alg';
import { KPuzzle } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { algorithmSet } from '../../shared/training/algorithm-sets';
import { randomCross, randomRest } from './cross-solver';

let kpuzzle: KPuzzle;

beforeAll(async () => {
  kpuzzle = await puzzles['3x3x3'].kpuzzle();
});

function crossSolved(algorithm: string, start = ''): boolean {
  const { EDGES } = kpuzzle.defaultPattern().applyAlg(`${start} ${algorithm}`).patternData;

  return [4, 5, 6, 7].every((slot) => EDGES.pieces[slot] === slot && EDGES.orientation[slot] === 0);
}

function inverse(algorithm: string): string {
  return Alg.fromString(algorithm).invert().toString();
}

describe('cross solver', () => {
  it.each([1, 2, 3, 4, 5, 6, 7])('gives a cross of exactly %i moves', async (moves) => {
    const solution = await randomCross(moves);

    expect(solution.split(' ')).toHaveLength(moves);
    expect(crossSolved('', inverse(solution))).toBe(false);
    expect(crossSolved(solution, `${randomRest()} ${inverse(solution)}`)).toBe(true);
  });

  it('mixes the rest without touching the cross', () => {
    const rest = randomRest();

    expect(crossSolved(rest)).toBe(true);
    expect(kpuzzle.defaultPattern().applyAlg(rest).isIdentical(kpuzzle.defaultPattern())).toBe(
      false,
    );
  });

  it('names each example of the set by its number of moves', () => {
    const { cases } = algorithmSet('cross');

    expect(cases).toHaveLength(7);
    for (const [index, { id, algorithms }] of cases.entries()) {
      expect(id).toBe(`cross/${index + 1}`);
      expect(algorithms[0].split(' ')).toHaveLength(index + 1);
      expect(crossSolved('', inverse(algorithms[0]))).toBe(false);
    }
  });
});
