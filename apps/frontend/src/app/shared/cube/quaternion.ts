export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export const IDENTITY: Quaternion = { x: 0, y: 0, z: 0, w: 1 };

export function multiply(a: Quaternion, b: Quaternion): Quaternion {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}

export function aboutAxis(axis: 'x' | 'y', radians: number): Quaternion {
  const sin = Math.sin(radians / 2);

  return { x: axis === 'x' ? sin : 0, y: axis === 'y' ? sin : 0, z: 0, w: Math.cos(radians / 2) };
}

export function conjugate({ x, y, z, w }: Quaternion): Quaternion {
  return { x: -x, y: -y, z: -z, w };
}

// CSS's y axis points down where the cube's points up: the rotation is mirrored on it.
export function cssMatrix({ x, y, z, w }: Quaternion): string {
  const m = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
  const flip = [1, -1, 1];
  const at = (row: number, column: number): number =>
    Number((flip[row] * m[row][column] * flip[column]).toFixed(5));

  return `matrix3d(${[0, 1, 2]
    .flatMap((column) => [at(0, column), at(1, column), at(2, column), 0])
    .join(', ')}, 0, 0, 0, 1)`;
}

// A three-quarter view, with the top, front and right faces in sight.
export const THREE_QUARTER = multiply(aboutAxis('x', 0.5), aboutAxis('y', -0.65));
