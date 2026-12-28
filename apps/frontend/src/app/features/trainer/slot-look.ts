import { STICKERS } from '../../shared/cube/facelets';
import { CaseLook, TrainerCase } from './trainer-case';

// A sticker of a piece the step does not care about.
export const IGNORED_STICKER = 'X';

export interface SlotLook {
  corner: { place: 'top' | 'slot'; white: 'up' | 'right' | 'front' | 'down' };
  // On top, the colour looking up. In its place, whether it is the right way round.
  edge:
    | { place: 'front' | 'right' | 'back' | 'left'; up: 'green' | 'orange' }
    | { place: 'slot'; flipped: boolean };
}

// For each sticker, those of its piece, itself included.
const PIECES: readonly number[][] = STICKERS.map(({ position }) =>
  STICKERS.flatMap((other, index) =>
    other.position.every((each, axis) => each === position[axis]) ? [index] : [],
  ),
);
// Kociemba's indexes, the top sticker first.
const EDGES = { front: [7, 19], right: [5, 10], back: [1, 46], left: [3, 37] } as const;

const FOCUSED: readonly CaseLook[] = ['cross', 'first-layer', 'two-layers'];

// Greys the last layer's pieces wherever they are, and the second layer's while the first is being made.
export function focusOn(look: CaseLook, facelets: string): string {
  if (!FOCUSED.includes(look)) {
    return facelets;
  }

  return [...facelets]
    .map((sticker, index) => {
      const colours = PIECES[index].map((each) => facelets[each]);
      const centre = colours.length === 1;
      const later =
        colours.includes('U') ||
        (look !== 'two-layers' && !colours.includes('D')) ||
        (look === 'cross' && colours.length === 3);

      return later && !centre ? IGNORED_STICKER : sticker;
    })
    .join('');
}

// Greys what a step of the last layer leaves for later: solved in full, it would seem to end the cube.
export function focusOnStep(
  look: CaseLook,
  { edgesOnly, turnedLater }: TrainerCase,
  facelets: string,
): string {
  return [...focusOn(look, facelets)]
    .map((sticker, index) => {
      const colours = PIECES[index].map((each) => facelets[each]);
      if (!colours.includes('U') || colours.length === 1) {
        return sticker;
      }
      const corner = colours.length === 3;
      const later =
        (edgesOnly && (corner || (look === 'orientation' && sticker !== 'U'))) ||
        (turnedLater && corner && sticker === 'U');

      return later ? IGNORED_STICKER : sticker;
    })
    .join('');
}

// Where the front right corner and its edge are, and how they look.
export function slotLook(facelets: string): SlotLook {
  const corner = (
    [
      ['top', 'up', 8],
      ['top', 'right', 9],
      ['top', 'front', 20],
      ['slot', 'down', 29],
      ['slot', 'right', 15],
      ['slot', 'front', 26],
    ] as const
  ).find(([, , index]) => facelets[index] === 'D');
  if (corner === undefined) {
    throw new Error('The corner is neither above its place nor in it');
  }
  const [place, white] = corner;
  for (const [side, [up, out]] of Object.entries(EDGES)) {
    const colours = facelets[up] + facelets[out];
    if (colours === 'FR' || colours === 'RF') {
      return {
        corner: { place, white },
        edge: { place: side as keyof typeof EDGES, up: colours === 'FR' ? 'green' : 'orange' },
      };
    }
  }

  return { corner: { place, white }, edge: { place: 'slot', flipped: facelets[23] !== 'F' } };
}
