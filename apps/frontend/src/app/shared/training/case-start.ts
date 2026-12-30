import { scrambledFacelets } from '../cube/cube-pattern';

const starts = new Map<string, Promise<string>>();

// The cube the algorithm solves.
export function startOf(algorithm: string): Promise<string> {
  let start = starts.get(algorithm);
  if (!start) {
    start = import('cubing/alg').then(({ Alg }) =>
      scrambledFacelets(Alg.fromString(algorithm).invert().toString()),
    );
    starts.set(algorithm, start);
  }

  return start;
}

// The cube before each move, then after the last. The goal is what the algorithm leads to, solved by default.
export async function statesOf(algorithm: string, goal = ''): Promise<string[]> {
  const { Alg } = await import('cubing/alg');
  const setup = Alg.fromString(algorithm).invert().toString();
  const moves = algorithm === '' ? [] : algorithm.split(' ');

  return Promise.all(
    [...moves, ''].map((_, index) =>
      scrambledFacelets([goal, setup, ...moves.slice(0, index)].join(' ').trim()),
    ),
  );
}
