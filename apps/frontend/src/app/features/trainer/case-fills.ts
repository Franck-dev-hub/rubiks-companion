import { CubeFace } from '../../shared/cubes/cube';
import { IGNORED_STICKER } from './slot-look';

export const IGNORED = 'var(--sticker-ignored)';

// Yellow on top and green in front: how CFOP solvers hold the cube for the last layer.
export const FACE_FILLS: Record<CubeFace | typeof IGNORED_STICKER, string> = {
  U: 'var(--sticker-yellow)',
  D: 'var(--sticker-white)',
  F: 'var(--sticker-green)',
  B: 'var(--sticker-blue)',
  R: 'var(--sticker-orange)',
  L: 'var(--sticker-red)',
  [IGNORED_STICKER]: 'var(--sticker-later)',
};
