import { SOLVED_FACELETS } from '../../shared/cube/facelets';
import { focusOnStep } from '../../shared/training/slot-look';
import { CaseLook, TrainerCase } from '../../shared/training/trainer-case';

export type StepId =
  | 'hold'
  | 'sexy'
  | 'cross'
  | 'corners'
  | 'edges'
  | 'yellow-cross'
  | 'yellow-edges'
  | 'yellow-corners'
  | 'turn-corners';

// What a cube shows: the moves it plays, where they lead, and the pieces that keep their colours.
export interface Scene {
  moves: readonly string[];
  // The moves that lead from a solved cube to where the scene ends.
  goal: string;
  look: CaseLook;
  pieces: Pick<TrainerCase, 'edgesOnly' | 'turnedLater'>;
  // Only the centres: any scrambled cube fits.
  scrambled?: boolean;
  // What it shows is on the white side.
  fromBelow?: boolean;
}

// A gesture learnt by heart, with its own lesson.
export interface Story extends Scene {
  // Also its address, and the key of its name.
  id: string;
  // What the lesson makes learnt. A case of the trainer comes back there too.
  caseId: string;
  // Two mirror gestures tell one story.
  words: string;
  // The parts of a long story, each from its first move.
  chapters: readonly (readonly [from: number, name: string])[];
}

export type PartName = 'sexy' | 'sexy-left' | 'around' | 'roof' | 'turn' | 'turn-back' | 'flip';

// One line of a recipe: a gesture by its name, or its letters when it has none.
export interface Part {
  name: PartName | null;
  moves: readonly string[];
  times: number;
}

// One thing to read or to do.
export interface Page extends Scene {
  id: string;
  parts: readonly Part[];
  lesson: Story | null;
  // The user turns the cube.
  free: boolean;
}

export interface PathStep {
  id: StepId;
  pages: readonly Page[];
  // How the cube looks when the step begins.
  start: Scene;
}

// Every step is made of the first, but for the yellow edges.
const SEXY = "R U R' U'";
const SEXY_LEFT = "L' U' L U";
// The cross but for one edge, white facing up on the top.
const EDGE_UP = "F2 U'";
// The two edges of the second layer: the cube turns between the two gestures.
const EDGE_RIGHT = `U ${SEXY} y ${SEXY_LEFT}`;

function undo(moves: string): string {
  return moves
    .split(' ')
    .reverse()
    .map((move) => (move.endsWith('2') ? move : move.endsWith("'") ? move[0] : `${move}'`))
    .join(' ');
}

const part = (moves: string, times = 1): Part => ({ name: null, moves: moves.split(' '), times });
const sexy = (times = 1): Part => ({ ...part(SEXY, times), name: 'sexy' });
const sexyLeft = (times = 1): Part => ({ ...part(SEXY_LEFT, times), name: 'sexy-left' });
// The sexy move between two quarter turns of the front.
const around = (times: number): Part => ({
  ...part(`F ${SEXY} F'`, times),
  name: 'around',
});
const turn: Part = { ...part('y'), name: 'turn' };
const turnBack: Part = { ...part("y'"), name: 'turn-back' };
const flip: Part = { ...part('z2'), name: 'flip' };

const FULL: Scene = { moves: [], goal: '', look: 'permutation', pieces: {} };
const SCRAMBLED: Scene = { ...FULL, scrambled: true };
const CROSS: Scene = { ...FULL, look: 'cross' };
const FIRST_LAYER: Scene = { ...FULL, look: 'first-layer' };
const TWO_LAYERS: Scene = { ...FULL, look: 'two-layers' };
const YELLOW_CROSS: Scene = { ...FULL, look: 'orientation', pieces: { edgesOnly: true } };
const YELLOW_EDGES: Scene = { ...FULL, pieces: { edgesOnly: true } };
const CORNERS_PLACED: Scene = { ...FULL, pieces: { turnedLater: true } };

function page(id: string, scene: Scene, parts: readonly Part[] = [], goal = scene.goal): Page {
  const moves = parts.flatMap((each) =>
    Array.from({ length: each.times }, () => each.moves).flat(),
  );

  return { ...scene, id, parts, moves, goal, lesson: null, free: false };
}

function lesson(id: string, story: Story, parts: readonly Part[]): Page {
  return { ...page(id, story, parts), lesson: story };
}

const gesture = (id: string, moves: string, scene: Scene, told: Partial<Story>): Story => ({
  ...scene,
  id,
  caseId: `path/${id}`,
  words: 'sexy',
  chapters: [],
  moves: moves.split(' '),
  ...told,
});

const SEXY_STORY = gesture('sexy', SEXY, FULL, { goal: SEXY });
const SEXY_LEFT_STORY = gesture('sexy-left', SEXY_LEFT, FULL, { goal: SEXY_LEFT });
const ROOF_MOVES = "R U R' U R U2 R' U";
const ROOF_STORY = gesture('roof', ROOF_MOVES, YELLOW_EDGES, {
  caseId: 'lbl/edges-adjacent',
  words: 'roof',
  chapters: [
    [1, 'leave'],
    [4, 'home'],
  ],
});

export const STORIES: readonly Story[] = [SEXY_STORY, SEXY_LEFT_STORY, ROOF_STORY];

export const PATH_STEPS: readonly PathStep[] = [
  {
    id: 'hold',
    start: SCRAMBLED,
    pages: [page('centres', SCRAMBLED), { ...page('letters', FULL), free: true }],
  },
  {
    id: 'sexy',
    start: SCRAMBLED,
    pages: [lesson('learn', SEXY_STORY, [sexy()]), page('six', FULL, [sexy(6)])],
  },
  {
    id: 'cross',
    start: SCRAMBLED,
    pages: [
      page('goal', { ...CROSS, fromBelow: true }),
      page('down', CROSS, [part('U'), part('F2')]),
      page('middle', CROSS, [sexy()], EDGE_UP),
      page('flipped', CROSS, [part('F'), sexy(), part("F'")], EDGE_UP),
      page('below', CROSS, [part('F2')], `${EDGE_UP} R2 U`),
      page('done', { ...CROSS, fromBelow: true }),
    ],
  },
  {
    id: 'corners',
    start: CROSS,
    pages: [
      page('bring', FIRST_LAYER, [part('U')], undo(`${SEXY} ${SEXY} ${SEXY}`)),
      page('insert', FIRST_LAYER, [sexy(3)]),
      page('stuck', FIRST_LAYER, [sexy(2)]),
      page('done', { ...FIRST_LAYER, fromBelow: true }),
    ],
  },
  {
    id: 'edges',
    start: FIRST_LAYER,
    pages: [
      lesson('learn', SEXY_LEFT_STORY, [sexyLeft()]),
      page('bring', TWO_LAYERS, [part("U'")], `y ${undo(EDGE_RIGHT)}`),
      page('right', TWO_LAYERS, [part('U'), sexy(), turn, sexyLeft()], 'y'),
      page('left', TWO_LAYERS, [part("U'"), sexyLeft(), turnBack, sexy()], "y'"),
      page(
        'stuck',
        TWO_LAYERS,
        // Out, back above its colour, then in again the right way round.
        [sexy(), turn, sexyLeft(), part("U y'"), part('U'), sexy(), turn, sexyLeft()],
        'y',
      ),
      page('done', TWO_LAYERS),
    ],
  },
  {
    id: 'yellow-cross',
    start: TWO_LAYERS,
    pages: [
      page('line', YELLOW_CROSS, [part('F'), sexy(), part("F'")]),
      page('angle', YELLOW_CROSS, [around(2)]),
      // The first one makes an angle, at the front right.
      page('dot', YELLOW_CROSS, [around(1), part('U2'), around(2)]),
      page('done', YELLOW_CROSS),
    ],
  },
  {
    id: 'yellow-edges',
    start: YELLOW_CROSS,
    pages: [lesson('learn', ROOF_STORY, [{ ...part(ROOF_MOVES), name: 'roof' }])],
  },
  {
    id: 'yellow-corners',
    start: YELLOW_EDGES,
    pages: [
      page('place', CORNERS_PLACED, [sexy(3), turn, sexyLeft(3)], 'y'),
      page('done', CORNERS_PLACED),
    ],
  },
  {
    id: 'turn-corners',
    start: CORNERS_PLACED,
    pages: [
      page('turn', FULL, [flip, sexy(2)], `z2 ${undo(`D ${SEXY} ${SEXY} ${SEXY} ${SEXY} D'`)}`),
      page('next', FULL, [part('D'), sexy(4), part("D'")], 'z2'),
    ],
  },
];

export function storyOf(id: string | undefined): Story | null {
  return STORIES.find((story) => story.id === id) ?? null;
}

const CENTRES = [...SOLVED_FACELETS]
  .map((sticker, index) => (index % 9 === 4 ? sticker : 'X'))
  .join('');

// The cube as the scene shows it: grey, the pieces it does not care about.
export function shownIn({ look, pieces, scrambled }: Scene, facelets: string): string {
  return scrambled ? CENTRES : focusOnStep(look, pieces as TrainerCase, facelets);
}
