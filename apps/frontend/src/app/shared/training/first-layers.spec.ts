import { Alg } from 'cubing/alg';
import { KPattern, KPuzzle } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { ALGORITHM_SETS, algorithmSet, lookOf } from './algorithm-sets';
import { startOf } from './case-start';
import { focusOn, focusOnStep, slotLook } from './slot-look';

let kpuzzle: KPuzzle;

beforeAll(async () => {
  kpuzzle = await puzzles['3x3x3'].kpuzzle();
});

function caseState(algorithm: string): KPattern {
  return kpuzzle.defaultPattern().applyAlg(Alg.fromString(algorithm).invert());
}

describe('F2L', () => {
  it('holds the 41 cases, each corner above its place or in it', async () => {
    const looks = await Promise.all(
      algorithmSet('f2l').cases.map(async ({ algorithms }) =>
        JSON.stringify(slotLook(await startOf(algorithms[0]))),
      ),
    );

    expect(new Set(looks).size).toBe(41);
    expect(looks).not.toContain(JSON.stringify(slotLook(await startOf(''))));
  });
});

describe('layer by layer', () => {
  const steps = Object.fromEntries(
    ALGORITHM_SETS.filter((set) => set.methods.includes('lbl'))
      .flatMap((set) => set.cases)
      .map((each) => [each.name, each.algorithms[0]]),
  );
  const lookAt = async (name: string) => slotLook(await startOf(steps[name]));

  it('starts each corner where its name says', async () => {
    const corners = {
      'corner-front': { place: 'top', white: 'front' },
      'corner-right': { place: 'top', white: 'right' },
      'corner-up': { place: 'top', white: 'up' },
      'corner-turned-right': { place: 'slot', white: 'right' },
      'corner-turned-front': { place: 'slot', white: 'front' },
    };
    for (const [name, corner] of Object.entries(corners)) {
      expect((await lookAt(name)).corner, name).toEqual(corner);
    }
  });

  it('starts each second-layer edge with its corner done, where its name says', async () => {
    const edges = {
      'edge-right': { place: 'front', up: 'orange' },
      'edge-left': { place: 'right', up: 'green' },
      'edge-flipped': { place: 'slot', flipped: true },
    };
    for (const [name, edge] of Object.entries(edges)) {
      expect(await lookAt(name), name).toEqual({ corner: { place: 'slot', white: 'down' }, edge });
    }
  });

  it('keeps what each step of the last layer has already solved', () => {
    for (const [name, algorithm] of Object.entries(steps)) {
      const { EDGES, CORNERS } = caseState(algorithm).patternData;
      const [edges, turned] = [EDGES.pieces.slice(0, 4), CORNERS.orientation.slice(0, 4)];
      const corners = CORNERS.pieces.slice(0, 4);
      if (/^(edges|corners|twist)-/.test(name)) {
        expect(EDGES.orientation.slice(0, 4), name).toEqual([0, 0, 0, 0]);
      }
      if (/^(corners|twist)-/.test(name)) {
        expect(edges, name).toEqual([0, 1, 2, 3]);
      }
      if (name.startsWith('twist-')) {
        expect(corners, name).toEqual([0, 1, 2, 3]);
        expect(turned.filter((each) => each !== 0).length, name).toBe(
          name === 'twist-three' ? 3 : 2,
        );
      }
    }
  });

  it('swaps two neighbours or two opposite edges, and leaves one corner or none in place', () => {
    const home = (name: string, orbit: 'EDGES' | 'CORNERS') =>
      caseState(steps[name])
        .patternData[orbit].pieces.slice(0, 4)
        .flatMap((piece, slot) => (piece === slot ? [slot] : []));
    const [first, second] = home('edges-adjacent', 'EDGES');

    expect((second - first) % 2).toBe(1);
    expect(home('edges-opposite', 'EDGES')).toEqual([1, 3]);
    expect(
      ['corners-a', 'corners-b', 'corners-swap'].map((name) => home(name, 'CORNERS').length),
    ).toEqual([1, 1, 0]);
  });

  it('greys what the step does not care about', async () => {
    const start = await startOf(steps['corner-right']);
    const visible = (look: 'first-layer' | 'two-layers') =>
      [...focusOn(look, start)].filter((each) => each !== 'X').length;

    // The centres, the cross and four corners, then the middle edges too.
    expect(visible('first-layer')).toBe(6 + 8 + 12);
    expect(visible('two-layers')).toBe(6 + 8 + 12 + 8);
  });

  // Solved, as the player leaves it.
  it.each([
    ['lbl-yellow-cross', 4 + 1, 0],
    ['lbl-yellow-edges', 4 + 1, 4],
    ['lbl-corners-placed', 4 + 1, 12],
    ['lbl-corners-turned', 9, 12],
  ] as const)('ends %s with only what it solves', async (id, yellow, sides) => {
    const set = algorithmSet(id);
    for (const each of set.cases) {
      const shown = focusOnStep(lookOf(set, each), each, await startOf("U U'"));
      const top = [...shown.slice(0, 9)].filter((sticker) => sticker !== 'X');
      const ring = [9, 18, 36, 45].flatMap((face) => [...shown.slice(face, face + 3)]);

      expect(top, each.name).toHaveLength(yellow);
      expect(
        ring.filter((sticker) => sticker !== 'X'),
        each.name,
      ).toHaveLength(sides);
    }
  });
});
