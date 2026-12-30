type Vector = readonly [number, number, number];

export const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

// Kociemba's layout: each face read row by row as seen from outside, U and D with F below and above.
const FACES: Record<string, { normal: Vector; right: Vector; down: Vector }> = {
  U: { normal: [0, 1, 0], right: [1, 0, 0], down: [0, 0, 1] },
  R: { normal: [1, 0, 0], right: [0, 0, -1], down: [0, -1, 0] },
  F: { normal: [0, 0, 1], right: [1, 0, 0], down: [0, -1, 0] },
  D: { normal: [0, -1, 0], right: [1, 0, 0], down: [0, 0, -1] },
  L: { normal: [-1, 0, 0], right: [0, 0, 1], down: [0, -1, 0] },
  B: { normal: [0, 0, -1], right: [-1, 0, 0], down: [0, -1, 0] },
};
const FACE_ORDER = 'URFDLB';

export interface Sticker {
  position: Vector;
  normal: Vector;
}

export const STICKERS: readonly Sticker[] = [...FACE_ORDER].flatMap((face) => {
  const { normal, right, down } = FACES[face];

  return Array.from({ length: 9 }, (_, index) => {
    const column = (index % 3) - 1;
    const row = Math.floor(index / 3) - 1;

    return {
      position: add(normal, add(scale(right, column), scale(down, row))),
      normal,
    };
  });
});

// The whole cube turns as this face does.
const ROTATIONS: Record<string, string> = { x: 'R', y: 'U', z: 'F' };

const QUARTER_TURNS: Record<string, number[]> = Object.fromEntries(
  [...FACE_ORDER, ...Object.keys(ROTATIONS)].map((face) => {
    const whole = face in ROTATIONS;
    const axis = FACES[ROTATIONS[face] ?? face].normal;

    return [
      face,
      STICKERS.map((sticker) => {
        if (!whole && dot(sticker.position, axis) < 1) {
          return indexOf(sticker);
        }

        return indexOf({
          position: clockwise(sticker.position, axis),
          normal: clockwise(sticker.normal, axis),
        });
      }),
    ];
  }),
);

export function turn(facelets: string, move: string): string {
  const quarters = move.endsWith('2') ? 2 : move.endsWith("'") ? 3 : 1;
  const target = QUARTER_TURNS[move[0]];
  if (target === undefined) {
    throw new Error(`Not an outer turn, nor a rotation: ${move}`);
  }

  let stickers = [...facelets];
  for (let count = 0; count < quarters; count++) {
    const next = Array<string>(54);
    stickers.forEach((sticker, index) => (next[target[index]] = sticker));
    stickers = next;
  }

  return stickers.join('');
}

// Solved in any orientation: a cube held another way round is still solved.
export function isSolved(facelets: string): boolean {
  return Array.from({ length: 6 }, (_, face) => facelets.slice(face * 9, face * 9 + 9)).every(
    (face) => new Set(face).size === 1,
  );
}

function indexOf(sticker: Sticker): number {
  return STICKERS.findIndex(
    (each) => same(each.position, sticker.position) && same(each.normal, sticker.normal),
  );
}

// A quarter turn clockwise seen from the face: -90° about its outward axis.
function clockwise(vector: Vector, axis: Vector): Vector {
  return add(scale(cross(axis, vector), -1), scale(axis, dot(axis, vector)));
}

function add(a: Vector, b: Vector): Vector {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale(a: Vector, factor: number): Vector {
  return [a[0] * factor, a[1] * factor, a[2] * factor];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vector, b: Vector): Vector {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function same(a: Vector, b: Vector): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}
