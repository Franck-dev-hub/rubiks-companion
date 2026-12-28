import type { KPuzzle } from 'cubing/kpuzzle';

const MOVES = [...'URFDLB'].flatMap((face) => [face, `${face}2`, `${face}'`]);
// The four edges of the bottom, in cubing.js's order.
const CROSS = [4, 5, 6, 7];
// An edge is in one of 12 places, either way round.
const SPOTS = 24;
const UNSEEN = 255;
// Each opens a slot and closes it: the cross stays, the rest is mixed.
const MIXERS = ["R U R'", "R U' R'", "L' U L", "L' U' L", "F' U F", "F' U' F", "B U B'", "B U' B'"];
const TOP_TURNS = ['U', 'U2', "U'"];

interface CrossTable {
  // For each move, where it takes an edge from each spot.
  turns: number[][];
  // For each cross, its fewest moves.
  distances: Uint8Array;
  // Every cross, the nearest to solved first.
  crosses: number[];
}

let table: Promise<CrossTable> | undefined;

// A cross that takes this many moves at best, as one of its shortest solutions.
export async function randomCross(moves: number): Promise<string> {
  const { turns, distances, crosses } = await (table ??= buildTable());
  const first = crosses.findIndex((cross) => distances[cross] === moves);
  const next = crosses.findIndex((cross) => distances[cross] > moves);
  let cross = pick(crosses.slice(first, next === -1 ? undefined : next));
  const solution: string[] = [];
  while (distances[cross] > 0) {
    const [move, closer] = pick(
      turns
        .map((turn, index) => [index, turned(cross, turn)])
        .filter(([, after]) => distances[after] === distances[cross] - 1),
    );
    solution.push(MOVES[move]);
    cross = closer;
  }

  return solution.join(' ');
}

// Mixes all but the cross, to go after a solution: its inverse then scrambles the whole cube.
export function randomRest(): string {
  return Array.from({ length: 12 }, () => `${pick(TOP_TURNS)} ${pick(MIXERS)}`).join(' ');
}

async function buildTable(): Promise<CrossTable> {
  const { puzzles } = await import('cubing/puzzles');
  const turns = turnsOf(await puzzles['3x3x3'].kpuzzle());
  const solved = CROSS.reduce((cross, place) => cross * SPOTS + place * 2, 0);
  const distances = new Uint8Array(SPOTS ** CROSS.length).fill(UNSEEN);
  distances[solved] = 0;
  const crosses = [solved];
  // Grows as it is read: each cross adds those one move further.
  for (const cross of crosses) {
    for (const turn of turns) {
      const after = turned(cross, turn);
      if (distances[after] === UNSEEN) {
        distances[after] = distances[cross] + 1;
        crosses.push(after);
      }
    }
  }

  return { turns, distances, crosses };
}

function turnsOf(kpuzzle: KPuzzle): number[][] {
  return MOVES.map((move) => {
    const { permutation, orientationDelta } =
      kpuzzle.moveToTransformation(move).transformationData['EDGES'];
    const turn: number[] = [];
    permutation.forEach((from, to) => {
      turn[from * 2] = to * 2 + orientationDelta[to];
      turn[from * 2 + 1] = to * 2 + (1 - orientationDelta[to]);
    });

    return turn;
  });
}

// Four spots written as one number in base 24.
function turned(cross: number, turn: readonly number[]): number {
  let [rest, unit, after] = [cross, 1, 0];
  while (unit < SPOTS ** CROSS.length) {
    after += turn[rest % SPOTS] * unit;
    rest = Math.floor(rest / SPOTS);
    unit *= SPOTS;
  }

  return after;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
