import { checkScramble } from '../../shared/scramble/scramble-check';
import { movePadOf, onLayer, withMove, withoutLastMove } from './move-pad';
import { PUZZLES } from '../../shared/cubes/events';

describe('move pad', () => {
  it('offers only moves the puzzle has, on every layer', async () => {
    for (const puzzle of PUZZLES) {
      const pad = movePadOf(puzzle);
      for (const layer of pad?.layers.length ? pad.layers : (['outer'] as const)) {
        const moves = (pad?.rows ?? []).flat().map((move) => onLayer(move, layer));
        if (moves.length > 0) {
          expect(await checkScramble(puzzle, moves.join(' ')), `${puzzle} ${layer}`).toMatchObject({
            valid: true,
          });
        }
      }
    }
  });

  it('leaves square-1 and clock to the field', () => {
    expect(movePadOf('sq1')).toBeNull();
    expect(movePadOf('clock')).toBeNull();
  });

  it('turns a face move into a wide one', () => {
    expect(onLayer("R'", 'wide')).toBe("Rw'");
    expect(onLayer('U2', 'wide3')).toBe('3Uw2');
  });

  it('adds and removes moves on the typed text', () => {
    expect(withMove('', 'R')).toBe('R');
    expect(withMove("R U' ", 'F2')).toBe("R U' F2");
    expect(withoutLastMove("R U' F2")).toBe("R U'");
    expect(withoutLastMove('R')).toBe('');
  });
});
