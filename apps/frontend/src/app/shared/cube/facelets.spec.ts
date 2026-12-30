import { SOLVED_FACELETS, isSolved, turn } from './facelets';

function apply(algorithm: string, from = SOLVED_FACELETS): string {
  return algorithm.split(' ').reduce(turn, from);
}

describe('facelets', () => {
  it('matches the state smartcube-web-bluetooth documents after F R', () => {
    expect(apply('F R')).toBe('UUFUUFLLFUUURRRRRRFFRFFDFFDRRBDDBDDBLLDLLDLLDLBBUBBUBB');
  });

  it('comes back after four quarter turns of any face, or a move and its inverse', () => {
    for (const face of 'URFDLB') {
      expect(apply(`${face} ${face} ${face} ${face}`), face).toBe(SOLVED_FACELETS);
      expect(apply(`${face} ${face}'`), face).toBe(SOLVED_FACELETS);
      expect(apply(`${face}2`), face).toBe(apply(`${face} ${face}`));
    }
  });

  it('comes back after six sexy moves', () => {
    expect(apply(Array(6).fill("R U R' U'").join(' '))).toBe(SOLVED_FACELETS);
  });

  it('turns the whole cube as the letters say', () => {
    expect(apply("x U x'")).toBe(apply('F'));
    expect(apply("y F y'")).toBe(apply('R'));
    expect(apply("z U z'")).toBe(apply('L'));
  });

  it('keeps nine stickers of each colour', () => {
    const scrambled = apply("D2 F' L U2 B R' D L2 F2 U' R2 B'");

    for (const face of 'URFDLB') {
      expect([...scrambled].filter((sticker) => sticker === face)).toHaveLength(9);
    }
  });

  it('tells a solved cube, in any orientation, from a scrambled one', () => {
    const turnedOver = 'DDDDDDDDDLLLLLLLLLFFFFFFFFFUUUUUUUUURRRRRRRRRBBBBBBBBB';

    expect(isSolved(SOLVED_FACELETS)).toBe(true);
    expect(isSolved(turnedOver)).toBe(true);
    expect(isSolved(apply('R'))).toBe(false);
  });

  it('refuses a slice', () => {
    expect(() => turn(SOLVED_FACELETS, 'M')).toThrow();
  });
});
