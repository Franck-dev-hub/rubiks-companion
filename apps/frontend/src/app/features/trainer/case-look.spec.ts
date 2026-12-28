import { ALGORITHM_SETS } from './algorithm-sets';
import { edgeShape, orientedCorners, permutationLook } from './case-look';
import { caseOf } from './last-layer';

const layerOf = (id: string) =>
  caseOf(ALGORITHM_SETS.flatMap((set) => set.cases).find((each) => each.id === id)!.algorithms[0]);

describe('what a case shows', () => {
  it('tells a bar of three from headlights and blocks', async () => {
    expect(permutationLook(await layerOf('pll/t'))).toEqual({
      bars: [],
      headlights: ['left'],
      blocks: ['front', 'back'],
    });
    expect(permutationLook(await layerOf('pll/f'))).toEqual({
      bars: ['left'],
      headlights: [],
      blocks: [],
    });
  });

  it('reads the yellow stickers of the 2-look OLL', async () => {
    expect(edgeShape(await layerOf('oll/line'))).toBe('line');
    expect(edgeShape(await layerOf('oll/angle'))).toBe('angle');
    expect(edgeShape(await layerOf('oll/dot'))).toBe('dot');
    expect(orientedCorners(await layerOf('oll/sune'))).toBe(1);
    expect(orientedCorners(await layerOf('oll/h'))).toBe(0);
    expect(orientedCorners(await layerOf('oll/headlights'))).toBe(2);
  });
});
