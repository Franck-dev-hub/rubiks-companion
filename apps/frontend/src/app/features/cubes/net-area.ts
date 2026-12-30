import { Face } from '../../shared/cubes/cube';

// Where each cube face sits in the cross-shaped net.
export const NET_AREA: Record<Face, string> = {
  U: '1 / 2',
  L: '2 / 1',
  F: '2 / 2',
  R: '2 / 3',
  B: '2 / 4',
  D: '3 / 2',
};
