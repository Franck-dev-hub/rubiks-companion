import { AlgorithmSetId } from '../../../core/drill';

// Five years of daily practice, from the first solve ever to an expert's times.
export const EXPERT_DAYS = 1825;

const learn = (setId: AlgorithmSetId, prefix: string, names: readonly (string | number)[]) =>
  names.map((name) => ({ setId, caseId: `${prefix}${name}` }));
const from = (first: number, last: number): number[] =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

// The sets in the order they are learnt: first day, days to go through the cases, last day drilled,
// then the time of a case in seconds, new and mastered, and the share spent recognising it.
export const LESSONS: {
  cases: { setId: AlgorithmSetId; caseId: string }[];
  days: [number, number, number];
  seconds: [number, number];
  seeing: number;
}[] = [
  {
    cases: learn('lbl-first-layer', 'lbl/corner-', [
      'front',
      'right',
      'up',
      'turned-right',
      'turned-front',
    ]),
    days: [0, 3, 40],
    seconds: [22, 5],
    seeing: 0.5,
  },
  {
    cases: learn('lbl-second-layer', 'lbl/edge-', ['right', 'left', 'flipped']),
    days: [2, 3, 60],
    seconds: [20, 4.5],
    seeing: 0.4,
  },
  {
    cases: [
      ...learn('lbl-yellow-cross', 'oll/', ['dot', 'angle', 'line']),
      ...learn('lbl-yellow-edges', 'lbl/', ['edges-adjacent', 'edges-opposite']),
    ],
    days: [4, 4, 75],
    seconds: [14, 3.5],
    seeing: 0.4,
  },
  {
    cases: [
      ...learn('lbl-corners-placed', 'lbl/', ['corners-a', 'corners-b', 'corners-swap']),
      ...learn('lbl-corners-turned', 'lbl/', ['twist-two', 'twist-opposite', 'twist-three']),
    ],
    days: [7, 6, 75],
    seconds: [19, 6],
    seeing: 0.4,
  },
  {
    cases: learn('cross', 'cross/', from(1, 7)),
    days: [60, 14, EXPERT_DAYS],
    seconds: [16, 2.1],
    seeing: 0.55,
  },
  {
    cases: learn('f2l', 'f2l/', from(1, 41)),
    days: [75, 70, EXPERT_DAYS],
    seconds: [8.5, 1.05],
    seeing: 0.38,
  },
  {
    cases: learn('oll-2look', 'oll/', [
      'sune',
      'antisune',
      'h',
      'pi',
      'headlights',
      'chameleon',
      'bowtie',
    ]),
    days: [100, 16, 360],
    seconds: [6.5, 1.9],
    seeing: 0.35,
  },
  {
    cases: learn('pll-2look', 'pll/', ['t', 'y', 'ua', 'ub', 'h', 'z']),
    days: [125, 14, 205],
    seconds: [6.8, 2.4],
    seeing: 0.35,
  },
  {
    cases: learn(
      'pll',
      'pll/',
      'ja jb f aa ab ra rb v na nb e ga gb gc gd t y ua ub h z'.split(' '),
    ),
    days: [205, 75, EXPERT_DAYS],
    seconds: [6.2, 1.15],
    seeing: 0.36,
  },
  {
    cases: learn(
      'oll',
      'oll/',
      [33, 45, 44, 43, 51, 48, 31, 32, 37, 35, 57, 28, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
        .concat([46, 34, 47, 53, 54, 49, 50, 29, 30, 41, 42, 36, 38, 39, 40, 52, 55, 56])
        .concat([1, 2, 3, 4, 17, 18, 19, 20]),
    ),
    days: [360, 170, EXPERT_DAYS],
    seconds: [5.4, 1.0],
    seeing: 0.4,
  },
];
// How long after the day it is learnt a case comes back, then every three months or so.
export const REVIEWS = [0, 1, 3, 7, 14, 30, 60, 100, 160, 240, 330] as const;
