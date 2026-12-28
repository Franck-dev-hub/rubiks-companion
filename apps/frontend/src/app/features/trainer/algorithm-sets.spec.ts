import { Alg } from 'cubing/alg';
import { KPattern, KPuzzle } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { AlgorithmSetId } from '../../core/drill';
import { ALGORITHM_SETS, algorithmSet } from './algorithm-sets';
import { edgeShape } from './case-look';
import { LastLayer, caseOf } from './last-layer';

let kpuzzle: KPuzzle;

beforeAll(async () => {
  kpuzzle = await puzzles['3x3x3'].kpuzzle();
});

function caseState(algorithm: string): KPattern {
  return kpuzzle.defaultPattern().applyAlg(Alg.fromString(algorithm).invert());
}

function cases(set: AlgorithmSetId): Record<string, string> {
  return Object.fromEntries(algorithmSet(set).cases.map((each) => [each.name, each.algorithms[0]]));
}

const lastLayerSets = ALGORITHM_SETS.filter(
  (set) => !['cross', 'f2l', 'lbl-first-layer', 'lbl-second-layer'].includes(set.id),
);
const slotCases = ALGORITHM_SETS.filter(
  (set) => set.id !== 'cross' && !lastLayerSets.includes(set),
).flatMap((set) => set.cases);
const allAlgorithms = lastLayerSets.flatMap((set) =>
  set.cases.flatMap((each) => each.algorithms.map((algorithm) => ({ name: each.name, algorithm }))),
);

describe('algorithm sets', () => {
  it('give each case one id, the same in every set', () => {
    const byId = new Map<string, string>();
    for (const each of ALGORITHM_SETS.flatMap((set) => set.cases)) {
      expect(byId.get(each.id) ?? each.algorithms[0]).toBe(each.algorithms[0]);
      byId.set(each.id, each.algorithms[0]);
    }
  });

  it.each(allAlgorithms)('leave the first two layers solved: $name', ({ algorithm }) => {
    const state = caseState(algorithm).patternData;

    expect(state['CENTERS'].pieces).toEqual([0, 1, 2, 3, 4, 5]);
    expect(state['EDGES'].pieces.slice(4)).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
    expect(state['EDGES'].orientation.slice(4)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(state['CORNERS'].pieces.slice(4)).toEqual([4, 5, 6, 7]);
    expect(state['CORNERS'].orientation.slice(4)).toEqual([0, 0, 0, 0]);
  });

  it.each(slotCases)('open one place of the first two layers at most: $id', ({ algorithms }) => {
    const { EDGES, CORNERS } = caseState(algorithms[0]).patternData;

    for (const slot of [4, 5, 6, 7, 9, 10, 11]) {
      expect([EDGES.pieces[slot], EDGES.orientation[slot]]).toEqual([slot, 0]);
    }
    for (const slot of [5, 6, 7]) {
      expect([CORNERS.pieces[slot], CORNERS.orientation[slot]]).toEqual([slot, 0]);
    }
  });

  it('group the OLL cases by what their yellow edges draw', async () => {
    const { cases: all, groups } = algorithmSet('oll');
    expect(new Set(all).size).toBe(57);
    for (const { shape, cases: grouped } of groups!) {
      for (const each of grouped) {
        expect(edgeShape(await caseOf(each.algorithms[0])), each.name).toBe(shape);
      }
    }
  });

  it('solve an alternative algorithm to the case of the first, up to a U turn', () => {
    for (const each of ALGORITHM_SETS.flatMap((set) => set.cases)) {
      for (const alternative of each.algorithms.slice(1)) {
        expect(sameUpToU(alternative, each.algorithms[0]), `${each.id}: ${alternative}`).toBe(true);
      }
    }
  });
});

describe('OLL', () => {
  it('holds the 57 cases, none the same up to a U turn', () => {
    const turned = (algorithm: string): string =>
      ['', 'U', 'U2', "U'"]
        .map((after) => {
          const { EDGES, CORNERS } = caseState(algorithm).applyAlg(after).patternData;

          return [...EDGES.orientation.slice(0, 4), ...CORNERS.orientation.slice(0, 4)].join('');
        })
        .sort()[0];
    const shapes = Object.values(cases('oll')).map(turned);

    expect(new Set(shapes).size).toBe(57);
    expect(shapes).not.toContain('00000000');
  });
});

describe('PLL', () => {
  const pll = cases('pll');

  it('holds the 21 cases, none the same up to a U turn before or after', () => {
    const names = Object.keys(pll);
    expect(names).toHaveLength(21);
    for (const [index, name] of names.entries()) {
      for (const other of names.slice(index + 1)) {
        expect(sameUpToU(pll[name], pll[other]), `${name} and ${other}`).toBe(false);
      }
    }
  });

  it('only moves pieces, never turns one', () => {
    for (const algorithm of Object.values(pll)) {
      const state = caseState(algorithm).patternData;

      expect(state['EDGES'].orientation.slice(0, 4)).toEqual([0, 0, 0, 0]);
      expect(state['CORNERS'].orientation.slice(0, 4)).toEqual([0, 0, 0, 0]);
    }
  });

  it('moves only the corners in A and E, only the edges in U, H and Z', () => {
    for (const [name, algorithm] of Object.entries(pll)) {
      const state = caseState(algorithm).patternData;
      const edgesMoved = state['EDGES'].pieces.slice(0, 4).join() !== '0,1,2,3';
      const cornersMoved = state['CORNERS'].pieces.slice(0, 4).join() !== '0,1,2,3';

      expect([edgesMoved, cornersMoved], name).toEqual([
        !['Aa', 'Ab', 'E'].includes(name),
        !['Ua', 'Ub', 'H', 'Z'].includes(name),
      ]);
    }
  });

  it('pictures each case with the top solved and 3 stickers of each side colour around it', async () => {
    for (const algorithm of Object.values(pll)) {
      const layer = await caseOf(algorithm);
      const sides = [...layer.back, ...layer.right, ...layer.front, ...layer.left];

      expect(layer.top).toEqual(Array(9).fill('U'));
      expect(
        ['B', 'R', 'F', 'L'].map((face) => sides.filter((each) => each === face).length),
      ).toEqual([3, 3, 3, 3]);
    }
  });
  it('pictures the H-perm with headlights on every side, and the U-perms with one solved side', async () => {
    const sides = (layer: LastLayer) => [layer.back, layer.right, layer.front, layer.left];

    for (const side of sides(await caseOf(pll['H']))) {
      expect(side[0]).toBe(side[2]);
      expect(side[1]).not.toBe(side[0]);
    }
    for (const name of ['Ua', 'Ub']) {
      const solved = sides(await caseOf(pll[name])).filter((side) => new Set(side).size === 1);
      expect(solved, name).toHaveLength(1);
    }
  });
});

describe('2-look OLL', () => {
  const oll = cases('oll-2look');
  const edges = (layer: LastLayer): boolean[] =>
    [1, 5, 7, 3].map((index) => layer.top[index] === 'U');
  const corners = (layer: LastLayer): boolean[] =>
    [0, 2, 8, 6].map((index) => layer.top[index] === 'U');

  it('orients two opposite edges on the line, two neighbours on the angle, none on the dot', async () => {
    const line = edges(await caseOf(oll['Line']));
    const angle = edges(await caseOf(oll['Angle']));

    expect(line.filter(Boolean)).toHaveLength(2);
    expect(line[0]).toBe(line[2]);
    expect(angle.filter(Boolean)).toHaveLength(2);
    expect(angle[0]).not.toBe(angle[2]);
    expect(edges(await caseOf(oll['Dot'])).filter(Boolean)).toHaveLength(0);
  });

  it('starts every corner case with the edges oriented, and as many corners as its name says', async () => {
    const oriented = { Sune: 1, Antisune: 1, H: 0, Pi: 0, Headlights: 2, Chameleon: 2, Bowtie: 2 };
    for (const [name, count] of Object.entries(oriented)) {
      const layer = await caseOf(oll[name]);

      expect(edges(layer), name).toEqual([true, true, true, true]);
      expect(corners(layer).filter(Boolean), name).toHaveLength(count);
    }
  });

  it('tells the two-corner cases apart by where the other corners look', async () => {
    const bowtie = corners(await caseOf(oll['Bowtie']));
    expect(bowtie[0]).toBe(bowtie[2]);

    expect(sidesShowingTop(await caseOf(oll['Headlights']))).toEqual([2]);
    expect(sidesShowingTop(await caseOf(oll['Chameleon']))).toEqual([1, 1]);
  });

  it('tells H from Pi by where the four corners look', async () => {
    expect(sidesShowingTop(await caseOf(oll['H']))).toEqual([2, 2]);
    expect(sidesShowingTop(await caseOf(oll['Pi']))).toEqual([1, 1, 2]);
  });
});

function sidesShowingTop(layer: LastLayer): number[] {
  return [layer.back, layer.right, layer.front, layer.left]
    .map((side) => side.filter((each) => each === 'U').length)
    .filter((count) => count > 0)
    .sort();
}

// Centres are left out: M moves turn them, and no one sees it.
function sameUpToU(algorithm: string, other: string): boolean {
  const target = pieces(caseState(other));
  const turns = ['', 'U', 'U2', "U'"];

  return turns.some((before) =>
    turns.some(
      (after) =>
        pieces(
          kpuzzle
            .defaultPattern()
            .applyAlg(`${before} ${Alg.fromString(algorithm).invert()} ${after}`),
        ) === target,
    ),
  );
}

function pieces(pattern: KPattern): string {
  const data = pattern.patternData;

  return JSON.stringify([data['EDGES'], data['CORNERS']]);
}
