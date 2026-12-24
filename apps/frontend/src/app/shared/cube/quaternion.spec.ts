import { IDENTITY, conjugate, cssMatrix, multiply } from './quaternion';

describe('quaternions', () => {
  const quarterAboutY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

  it('undoes a rotation with its conjugate', () => {
    const back = multiply(conjugate(quarterAboutY), quarterAboutY);

    expect(back.w).toBeCloseTo(1);
    expect(back.y).toBeCloseTo(0);
  });

  it('writes no rotation as the identity matrix', () => {
    expect(cssMatrix(IDENTITY)).toBe('matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)');
  });

  it('turns the cube left to right the same way on screen', () => {
    // A quarter turn about the up axis brings the front face to the right, in both systems.
    expect(cssMatrix(quarterAboutY)).toBe(
      'matrix3d(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)',
    );
  });
});
