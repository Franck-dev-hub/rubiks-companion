import { checkScramble } from './scramble-check';

describe('checkScramble', () => {
  it('accepts the notation of each puzzle, in its standard form', async () => {
    expect(await checkScramble('333', "  R U  R' U'  ")).toEqual({
      valid: true,
      moves: "R U R' U'",
    });
    expect(await checkScramble('minx', 'R++ D-- U')).toEqual({ valid: true, moves: 'R++ D-- U' });
    expect(await checkScramble('pyram', "L' U r b'")).toMatchObject({ valid: true });
  });

  it('refuses a move the puzzle does not have', async () => {
    expect(await checkScramble('333', 'R U X')).toEqual({ valid: false });
    expect(await checkScramble('pyram', 'R U Q')).toEqual({ valid: false });
  });

  it('refuses anything that is not notation', async () => {
    expect(await checkScramble('333', "R'; DROP TABLE solves; --")).toEqual({ valid: false });
    expect(await checkScramble('333', '<img src=x onerror=alert(1)>')).toEqual({ valid: false });
  });
});
