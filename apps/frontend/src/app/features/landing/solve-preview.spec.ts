import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { SUPERFLIP } from './solve-preview';

describe('SUPERFLIP', () => {
  it('leaves every corner in place and flips every edge', () => {
    const facelets = [...SUPERFLIP.split(' ').reduce(turn, SOLVED_FACELETS)];
    const wrong = facelets.flatMap((face, index) =>
      face === SOLVED_FACELETS[index] ? [] : [index % 9],
    );

    expect(wrong).toHaveLength(24);
    expect(new Set(wrong)).toEqual(new Set([1, 3, 5, 7]));
  });
});
