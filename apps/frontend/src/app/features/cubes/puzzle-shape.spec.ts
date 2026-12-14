import { PUZZLES } from './events';
import { fitsShape, regionsOf } from './puzzle-shape';

describe('regionsOf', () => {
  it('gives each puzzle its paintable areas', () => {
    expect(Object.fromEntries(PUZZLES.map((puzzle) => [puzzle, regionsOf(puzzle).length]))).toEqual(
      {
        '222': 4,
        '333': 9,
        '444': 16,
        '555': 25,
        '666': 36,
        '777': 49,
        pyram: 9,
        minx: 6,
        skewb: 5,
        sq1: 8,
        clock: 9,
      },
    );
  });

  it('keeps every corner of the drawn pieces inside the 32 by 32 box', () => {
    for (const puzzle of ['pyram', 'skewb', 'minx', 'sq1'] as const) {
      for (const path of regionsOf(puzzle)) {
        for (const [, x, y] of path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) {
          expect([Number(x), Number(y)].every((value) => value >= 0 && value <= 32)).toBe(true);
        }
      }
    }
  });
});

describe('fitsShape', () => {
  it('drops an icon painted for another shape', () => {
    expect(fitsShape('333', Array<string>(9).fill('#fff'))).toBe(true);
    expect(fitsShape('444', Array<string>(9).fill('#fff'))).toBe(false);
    expect(fitsShape('333', null)).toBe(false);
  });
});
