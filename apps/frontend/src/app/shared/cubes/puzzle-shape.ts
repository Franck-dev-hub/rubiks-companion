import { PUZZLES, Puzzle } from './events';

type Point = [number, number];

// The paintable areas of a puzzle's icon, as SVG paths in a 32 by 32 box, in reading order.
export function regionsOf(puzzle: Puzzle): string[] {
  switch (puzzle) {
    case 'pyram':
      return pyraminx();
    case 'skewb':
      return skewb();
    case 'minx':
      return megaminx();
    case 'sq1':
      return squareOne();
    case 'clock':
      return clock();
    default:
      return grid(Number(puzzle[0]));
  }
}

// A stored icon is used only when it still fits the puzzle's shape.
export function fitsShape(puzzle: Puzzle, icon: string[] | null): icon is string[] {
  return icon !== null && icon.length === regionsOf(puzzle).length;
}

function grid(size: number): string[] {
  const gap = size <= 3 ? 1.6 : size <= 5 ? 1.1 : 0.8;
  const cell = (32 - gap * (size - 1)) / size;
  const radius = Math.min(1.4, cell / 5);
  const squares: string[] = [];
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      squares.push(roundedRect(column * (cell + gap), row * (cell + gap), cell, radius));
    }
  }

  return squares;
}

function pyraminx(): string[] {
  const at = (row: number, column: number): Point => [
    16 - (14 * row) / 3 + (28 / 3) * column,
    3 + (26 * row) / 3,
  ];
  const triangles: string[] = [];
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column <= row; column++) {
      triangles.push(polygon([at(row, column), at(row + 1, column), at(row + 1, column + 1)]));
      if (column < row) {
        triangles.push(polygon([at(row, column), at(row, column + 1), at(row + 1, column + 1)]));
      }
    }
  }

  return triangles;
}

function skewb(): string[] {
  return [
    polygon([
      [1, 1],
      [16, 1],
      [1, 16],
    ]),
    polygon([
      [16, 1],
      [31, 1],
      [31, 16],
    ]),
    polygon(
      [
        [16, 1],
        [31, 16],
        [16, 31],
        [1, 16],
      ],
      0.86,
    ),
    polygon([
      [1, 16],
      [16, 31],
      [1, 31],
    ]),
    polygon([
      [31, 16],
      [31, 31],
      [16, 31],
    ]),
  ];
}

function megaminx(): string[] {
  const corner = (radius: number, index: number): Point => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5;

    return [16 + radius * Math.cos(angle), 17 + radius * Math.sin(angle)];
  };
  const around = [0, 1, 2, 3, 4].map((index) =>
    polygon([corner(15.5, index), corner(15.5, index + 1), corner(7, index + 1), corner(7, index)]),
  );

  return [polygon([0, 1, 2, 3, 4].map((index) => corner(7, index))), ...around];
}

// The top face of a square-1: four kite corners and four thin edges around the centre.
function squareOne(): string[] {
  const rim: Point[] = [
    [1, 1],
    [12, 1],
    [20, 1],
    [31, 1],
    [31, 12],
    [31, 20],
    [31, 31],
    [20, 31],
    [12, 31],
    [1, 31],
    [1, 20],
    [1, 12],
  ];
  const centre: Point = [16, 16];
  const pieces: string[] = [];
  for (let index = 0; index < 12; index += 3) {
    const before = rim[(index + 11) % 12];
    pieces.push(polygon([centre, before, rim[index], rim[index + 1]]));
    pieces.push(polygon([centre, rim[index + 1], rim[index + 2]]));
  }

  return pieces;
}

function clock(): string[] {
  const dials: string[] = [];
  for (const y of [8, 16, 24]) {
    for (const x of [8, 16, 24]) {
      dials.push(`M${x - 3.4} ${y}a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0Z`);
    }
  }

  return dials;
}

function roundedRect(x: number, y: number, size: number, radius: number): string {
  const side = size - 2 * radius;

  return (
    `M${n(x + radius)} ${n(y)}h${n(side)}a${n(radius)} ${n(radius)} 0 0 1 ${n(radius)} ${n(radius)}` +
    `v${n(side)}a${n(radius)} ${n(radius)} 0 0 1 ${n(-radius)} ${n(radius)}h${n(-side)}` +
    `a${n(radius)} ${n(radius)} 0 0 1 ${n(-radius)} ${n(-radius)}v${n(-side)}` +
    `a${n(radius)} ${n(radius)} 0 0 1 ${n(radius)} ${n(-radius)}Z`
  );
}

// Shrunk towards its centre, so neighbouring pieces keep an even gap between them.
function polygon(points: Point[], scale = 0.82): string {
  const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length;

  return (
    points
      .map(
        ([x, y], index) =>
          `${index === 0 ? 'M' : 'L'}${n(cx + (x - cx) * scale)} ${n(cy + (y - cy) * scale)}`,
      )
      .join('') + 'Z'
  );
}

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export const PUZZLE_SHAPES = Object.fromEntries(
  PUZZLES.map((puzzle) => [puzzle, regionsOf(puzzle)]),
) as Record<Puzzle, string[]>;
