import { FACES } from './cube-model';
import { scrambledFacelets } from './cube-pattern';
import { STICKERS } from './facelets';
import { layerTurn } from './layer-turn';

type Vector = readonly number[];

// One quarter turn as CSS counts it, in the cube's own axes, where y points up.
const QUARTER: Record<string, (vector: Vector) => Vector> = {
  x: ([x, y, z]) => [x, z, -y],
  y: ([x, y, z]) => [z, y, -x],
  z: ([x, y, z]) => [y, -x, z],
};
const key = (...vectors: Vector[]) => vectors.map((each) => each.map((n) => n || 0)).join('|');

describe('layerTurn', () => {
  it.each(['R', "L'", 'U', "D'", 'F2', 'B', 'M', 'r', "f'", 'x', "y'"])(
    'turns the stickers of %s where cubing.js puts them',
    async (move) => {
      // Mixed first: on a solved cube, some wrong turns look right.
      const mix = "R U F' L2 D B'";
      const before = await scrambledFacelets(mix);
      const { axis, layers, quarters } = layerTurn(move);
      const after: string[] = [];
      STICKERS.forEach(({ position, normal }, index) => {
        let [place, facing]: Vector[] = [position, normal];
        if (layers.includes(position['xyz'.indexOf(axis)])) {
          for (let count = 0; count < (quarters + 4) % 4; count += 1) {
            [place, facing] = [QUARTER[axis](place), QUARTER[axis](facing)];
          }
        }
        const target = STICKERS.findIndex(
          (each) => key(each.position, each.normal) === key(place, facing),
        );
        after[target] = before[index];
      });

      expect(after.join('')).toBe(await scrambledFacelets(`${mix} ${move}`));
    },
  );

  it('reads the faces in the order of the stickers', () => {
    expect(FACES.map(({ face }) => face).join('')).toBe('URFDLB');
  });
});
