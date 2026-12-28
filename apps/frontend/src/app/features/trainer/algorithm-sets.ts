import { AlgorithmSetId } from '../../core/drill';
import { CROSS } from './algorithms/cross';
import { F2L } from './algorithms/f2l';
import {
  FIRST_LAYER_CORNERS,
  SECOND_LAYER_EDGES,
  YELLOW_CORNERS_PLACED,
  YELLOW_CORNERS_TURNED,
  YELLOW_EDGES,
} from './algorithms/lbl';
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

// Within a method, in the order of a solve: their place is the number of the step.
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
    id: 'lbl-yellow-cross',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'orientation',
    cases: YELLOW_CROSS,
  },
  {
    id: 'lbl-yellow-edges',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'permutation',
    cases: YELLOW_EDGES,
  },
  {
    id: 'lbl-corners-placed',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'permutation',
    cases: YELLOW_CORNERS_PLACED,
  },
  {
    id: 'lbl-corners-turned',
    methods: ['lbl'],
    level: 'beginner',
    picture: 'orientation',
    cases: YELLOW_CORNERS_TURNED,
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

// Its sets are only a part of the solve: numbers would promise a whole one.
const WITHOUT_STEPS: readonly Method[] = ['zz', 'roux'];

export interface MethodStep {
  method: Method;
  number: number;
  count: number;
}

// Where a set comes in the solve of a method that holds it.
export function stepOf(set: AlgorithmSet, method: Method | null): MethodStep | null {
  if (method === null || WITHOUT_STEPS.includes(method) || !set.methods.includes(method)) {
    return null;
  }
  const steps = ALGORITHM_SETS.filter((each) => each.methods.includes(method));

  return { method, number: steps.indexOf(set) + 1, count: steps.length };
}

export function lookOf(set: AlgorithmSet, trainerCase: TrainerCase): CaseLook {
  return trainerCase.picture ?? set.picture;
}
