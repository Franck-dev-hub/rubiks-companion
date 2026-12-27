import { scrambledFacelets } from '../../shared/cube/cube-pattern';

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
