import { rollingAverages, trimOf } from './averages';
import { Solve } from './solve';
import { Result } from './solve-time';
import { averageOf } from './stats';

describe('averages', () => {
  it('gives the same averages as the timer, DNFs included', () => {
    const results: Result[] = Array.from({ length: 60 }, (_, index) =>
      index % 9 === 4 ? 'DNF' : 1000 + ((index * 379) % 700),
    );
    const newestFirst = results
      .map((result) => ({
        timeMs: result === 'DNF' ? 1 : result * 10,
        penalty: result === 'DNF' ? 'DNF' : 'none',
      }))
      .reverse() as Solve[];

    for (const count of [5, 12]) {
      expect(rollingAverages(count, trimOf(count), results)).toEqual(
        results.map((_, index) => averageOf(count, newestFirst.slice(59 - index))),
      );
    }
  });
});
