import { LastLayer } from './last-layer';

export type Side = 'back' | 'right' | 'front' | 'left';
export type EdgeShape = 'dot' | 'line' | 'angle' | 'cross';

// What the picture shows, read from its stickers: nothing to write by hand for each case.
export interface PermutationLook {
  // Three stickers of one colour.
  bars: Side[];
  // The two corners alike, the edge between them not.
  headlights: Side[];
  // A corner and the edge next to it.
  blocks: Side[];
}

const SIDES: readonly Side[] = ['left', 'front', 'right', 'back'];

export function permutationLook(layer: LastLayer): PermutationLook {
  const look: PermutationLook = { bars: [], headlights: [], blocks: [] };
  for (const side of SIDES) {
    const [first, edge, last] = layer[side];
    if (first === edge && edge === last) {
      look.bars.push(side);
    } else if (first === last) {
      look.headlights.push(side);
    } else if (first === edge || edge === last) {
      look.blocks.push(side);
    }
  }

  return look;
}

export function edgeShape(layer: LastLayer): EdgeShape {
  const [back, left, right, front] = [1, 3, 5, 7].map((index) => layer.top[index] === 'U');
  switch ([back, left, right, front].filter(Boolean).length) {
    case 0:
      return 'dot';
    case 4:
      return 'cross';
    default:
      return (back && front) || (left && right) ? 'line' : 'angle';
  }
}

export function orientedCorners(layer: LastLayer): number {
  return [0, 2, 6, 8].filter((index) => layer.top[index] === 'U').length;
}
