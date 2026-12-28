import { AlgorithmSetId } from '../../core/drill';
import { CROSS } from './algorithms/cross';
import { F2L } from './algorithms/f2l';
import { FIRST_LAYER_CORNERS, LAST_LAYER, SECOND_LAYER_EDGES } from './algorithms/lbl';
import { CORNER_CASES, OLL_GROUPS, YELLOW_CROSS } from './algorithms/oll';
import { PLL } from './algorithms/pll';
import { CaseGroup, CaseLook, TrainerCase } from './trainer-case';

export type { TrainerCase } from './trainer-case';

// Written for this app and checked by cubing.js: see docs/architecture/algorithm-sets.md.

// The methods of the 3x3x3, in the order a learner usually meets them.
// 'cfop' is the full one, with a last layer in two looks: the choice of a user is stored under this name.
export const METHODS = ['lbl', 'cfop-4look', 'cfop', 'zz', 'roux'] as const;
export type Method = (typeof METHODS)[number];

// A method is as hard as the sets it ends with.
export const METHOD_LEVEL: Record<Method, Level> = {
  lbl: 'beginner',
  'cfop-4look': 'intermediate',
  cfop: 'advanced',
  zz: 'advanced',
  roux: 'advanced',
};

// From a first solve to the sets top speedcubers use.
export const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export type Level = (typeof LEVELS)[number];

export interface AlgorithmSet {
  id: AlgorithmSetId;
  // A set can serve several methods: ZZ ends with the same PLL as CFOP.
  methods: Method[];
  level: Level;
  picture: CaseLook;
  cases: TrainerCase[];
  // Its cases again, for a set too long to read in one go.
  groups?: CaseGroup[];
}

export const ALGORITHM_SETS: readonly AlgorithmSet[] = [
  {
    id: 'cross',
    methods: ['lbl', 'cfop-4look', 'cfop'],
    level: 'beginner',
    picture: 'cross',
    cases: CROSS,
  },
  {
    id: 'lbl-first-layer',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'first-layer',
    cases: FIRST_LAYER_CORNERS,
  },
  {
    id: 'lbl-second-layer',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'two-layers',
    cases: SECOND_LAYER_EDGES,
  },
  {
    id: 'lbl-last-layer',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'permutation',
    cases: LAST_LAYER,
  },
  {
    id: 'f2l',
    methods: ['cfop-4look', 'cfop'],
    level: 'intermediate',
    picture: 'two-layers',
    cases: F2L,
  },
  {
    id: 'oll-2look',
    // ZZ orients the edges first, so its last layer never needs the edge step.
    methods: ['cfop-4look'],
    level: 'intermediate',
    picture: 'orientation',
    cases: [...YELLOW_CROSS, ...CORNER_CASES],
  },
  {
    id: 'pll-2look',
    methods: ['cfop-4look', 'zz'],
    level: 'intermediate',
    picture: 'permutation',
    // Corners first, then edges: the order the two steps are learnt in.
    cases: ['pll/t', 'pll/y', 'pll/ua', 'pll/ub', 'pll/h', 'pll/z'].map(
      (id) => PLL.find((each) => each.id === id) as TrainerCase,
    ),
  },
  {
    id: 'oll',
    methods: ['cfop'],
    level: 'advanced',
    picture: 'orientation',
    cases: OLL_GROUPS.flatMap((group) => group.cases),
    groups: OLL_GROUPS,
  },
  { id: 'pll', methods: ['cfop', 'zz'], level: 'advanced', picture: 'permutation', cases: PLL },
];

export function algorithmSet(id: AlgorithmSetId): AlgorithmSet {
  return ALGORITHM_SETS.find((set) => set.id === id) as AlgorithmSet;
}

export function lookOf(set: AlgorithmSet, trainerCase: TrainerCase): CaseLook {
  return trainerCase.picture ?? set.picture;
}
