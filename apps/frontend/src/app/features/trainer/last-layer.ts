import { CubeFace } from '../../shared/cubes/cube';
import { scrambleNet } from '../../shared/scramble/scramble-net';

// The last layer seen from above, front at the bottom: back and front read left to right, left and right back to front.
export interface LastLayer {
  top: CubeFace[];
  back: CubeFace[];
  right: CubeFace[];
  front: CubeFace[];
  left: CubeFace[];
}

const cases = new Map<string, Promise<LastLayer>>();

export function caseOf(algorithm: string): Promise<LastLayer> {
  let layer = cases.get(algorithm);
  if (!layer) {
    layer = readCase(algorithm);
    cases.set(algorithm, layer);
  }

  return layer;
}

async function readCase(algorithm: string): Promise<LastLayer> {
  const { Alg } = await import('cubing/alg');
  const setup = Alg.fromString(algorithm).invert().toString();
  const [home, shown] = await Promise.all([scrambleNet('333', ''), scrambleNet('333', setup)]);
  const layer: LastLayer = { top: [], back: [], right: [], front: [], left: [] };

  for (const [sticker, face] of Object.entries(home!.faces)) {
    const [, orbit, slot] = /^(\w+)-l(\d+)-o\d+$/.exec(sticker) as RegExpExecArray;
    // cubing.js numbers the top layer's slots first.
    if (orbit === 'CENTERS' || Number(slot) > 3) {
      continue;
    }
    const piece = Object.entries(home!.faces)
      .filter(([other]) => other.startsWith(`${orbit}-l${slot}-`))
      .map(([, each]) => each);
    const column = piece.includes('L') ? 0 : piece.includes('R') ? 2 : 1;
    const row = piece.includes('B') ? 0 : piece.includes('F') ? 2 : 1;
    const seen = shown!.faces[sticker] as CubeFace;
    switch (face) {
      case 'U':
        layer.top[row * 3 + column] = seen;
        break;
      case 'F':
        layer.front[column] = seen;
        break;
      case 'B':
        layer.back[column] = seen;
        break;
      case 'R':
        layer.right[row] = seen;
        break;
      case 'L':
        layer.left[row] = seen;
        break;
    }
  }
  layer.top[4] = 'U';

  return layer;
}
