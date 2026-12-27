import { Face } from '../cubes/cube';
import { Puzzle } from '../cubes/events';
import { CUBING_PUZZLES } from './scramble-check';

// cubing.js fills each sticker of its solved net with its face's colour: these read the face back.
const CUBE_FILLS: Record<string, Face> = {
  white: 'U',
  '#ffffff': 'U',
  orange: 'L',
  '#ff8000': 'L',
  limegreen: 'F',
  '#44ee00': 'F',
  red: 'R',
  '#ff0000': 'R',
  '#26f': 'B',
  '#2266ff': 'B',
  yellow: 'D',
  '#f4f400': 'D',
};
const FILLS: Partial<Record<Puzzle, Record<string, Face>>> = {
  pyram: { limegreen: 'F', red: 'L', '#26f': 'R', yellow: 'D' },
  minx: {
    '#ffffff': 'U',
    '#008800': 'F',
    '#8800dd': 'L',
    '#f4f400': 'BL',
    '#0000ff': 'BR',
    '#ff0000': 'R',
    '#e8d0a0': 'C',
    '#3399ff': 'A',
    '#ff8000': 'I',
    '#99ff00': 'E',
    '#ff66cc': 'BF',
    '#888888': 'D',
  },
};

export interface ScrambleNet {
  // cubing.js's flat net of the puzzle, each sticker named 'ORBIT-l<slot>-o<orientation>'.
  svg: string;
  // The face each sticker shows once scrambled.
  faces: Record<string, Face>;
  // The parts of a slot its piece does not cover, on a square-1.
  empty: string[];
}

// cubing.js draws every square-1 slot with the shapes of both a corner and an edge, and greys out the unused ones.
const EMPTY_FILL = '#D8D8D8';

// The clock is drawn with hands, not stickers: it has no net to colour.
export async function scrambleNet(puzzle: Puzzle, scramble: string): Promise<ScrambleNet | null> {
  if (puzzle === 'clock') {
    return null;
  }

  const [{ Alg }, { puzzles }] = await Promise.all([
    import('cubing/alg'),
    import('cubing/puzzles'),
  ]);
  const definition = puzzles[CUBING_PUZZLES[puzzle]];
  const [svg, kpuzzle] = await Promise.all([definition.svg(), definition.kpuzzle()]);
  const fills = FILLS[puzzle] ?? CUBE_FILLS;
  const solved = new Map<string, string>();
  for (const [, id, fill] of svg.matchAll(
    /\sid="([\w]+-l\d+-o\d+)"[^>]*?style="fill: ?([^";]+)/g,
  )) {
    solved.set(id, fill);
  }

  const pattern = kpuzzle.defaultPattern().applyAlg(Alg.fromString(scramble));
  const faces: Record<string, Face> = {};
  const empty: string[] = [];
  for (const id of solved.keys()) {
    const [, orbit, slot, orientation] = /^(\w+)-l(\d+)-o(\d+)$/.exec(id) as RegExpExecArray;
    const state = pattern.patternData[orbit];
    const count =
      kpuzzle.definition.orbits.find((each) => each.orbitName === orbit)?.numOrientations ?? 1;
    // A sticker shows the solved sticker of the piece now in its slot, turned back by its twist, as cubing.js's own 2D player does.
    const turned =
      (((Number(orientation) - state.orientation[Number(slot)]) % count) + count) % count;
    const fill = solved.get(`${orbit}-l${state.pieces[Number(slot)]}-o${turned}`) ?? '';
    const face = fills[fill];
    if (face !== undefined) {
      faces[id] = face;
    } else if (fill === EMPTY_FILL) {
      empty.push(id);
    }
  }

  return { svg, faces, empty };
}
