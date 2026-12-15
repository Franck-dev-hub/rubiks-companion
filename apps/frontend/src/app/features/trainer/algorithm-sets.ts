// Written for this app and checked by cubing.js: see docs/architecture/algorithm-sets.md.
export type AlgorithmSetId = 'oll-2look' | 'pll-2look' | 'pll';

// The methods of the 3x3x3, in the order a learner usually meets them.
export const METHODS = ['cfop', 'zz', 'roux'] as const;
export type Method = (typeof METHODS)[number];

// From a first solve to the sets top speedcubers use.
export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export interface TrainerCase {
  // Stored with each drill: never rename one, and a case shared by two sets keeps one id.
  id: string;
  // Cubers use the English name in every language.
  name: string;
  // The first one is taught.
  algorithms: string[];
  // The edge step of 2-look OLL ignores the corners, so its picture greys them.
  edgesOnly?: boolean;
}

export interface AlgorithmSet {
  id: AlgorithmSetId;
  // A set can serve several methods: ZZ ends with the same PLL as CFOP.
  methods: Method[];
  level: Level;
  // A PLL picture needs each sticker's colour, an OLL one only which stickers face up.
  picture: 'permutation' | 'orientation';
  cases: TrainerCase[];
}

const PLL: TrainerCase[] = [
  { id: 'pll/aa', name: 'Aa', algorithms: ["x R' U R' D2 R U' R' D2 R2 x'"] },
  { id: 'pll/ab', name: 'Ab', algorithms: ["x R2 D2 R U R' D2 R U' R x'"] },
  { id: 'pll/e', name: 'E', algorithms: ["x' R U' R' D R U R' D' R U R' D R U' R' D' x"] },
  { id: 'pll/f', name: 'F', algorithms: ["R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"] },
  { id: 'pll/ga', name: 'Ga', algorithms: ["R2 U R' U R' U' R U' R2 U' D R' U R D'"] },
  { id: 'pll/gb', name: 'Gb', algorithms: ["R' U' R U D' R2 U R' U R U' R U' R2 D"] },
  { id: 'pll/gc', name: 'Gc', algorithms: ["R2 U' R U' R U R' U R2 U D' R U' R' D"] },
  { id: 'pll/gd', name: 'Gd', algorithms: ["R U R' U' D R2 U' R U' R' U R' U R2 D'"] },
  { id: 'pll/h', name: 'H', algorithms: ['M2 U M2 U2 M2 U M2'] },
  { id: 'pll/ja', name: 'Ja', algorithms: ["R' U L' U2 R U' R' U2 R L"] },
  { id: 'pll/jb', name: 'Jb', algorithms: ["R U R' F' R U R' U' R' F R2 U' R'"] },
  {
    id: 'pll/na',
    name: 'Na',
    algorithms: ["R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"],
  },
  { id: 'pll/nb', name: 'Nb', algorithms: ["R' U R U' R' F' U' F R U R' F R' F' R U' R"] },
  { id: 'pll/ra', name: 'Ra', algorithms: ["R U' R' U' R U R D R' U' R D' R' U2 R'"] },
  { id: 'pll/rb', name: 'Rb', algorithms: ["R2 F R U R U' R' F' R U2 R' U2 R"] },
  { id: 'pll/t', name: 'T', algorithms: ["R U R' U' R' F R2 U' R' U' R U R' F'"] },
  { id: 'pll/ua', name: 'Ua', algorithms: ["M2 U M U2 M' U M2"] },
  { id: 'pll/ub', name: 'Ub', algorithms: ["M2 U' M U2 M' U' M2"] },
  { id: 'pll/v', name: 'V', algorithms: ["R U' R U R' D R D' R U' D R2 U R2 D' R2"] },
  { id: 'pll/y', name: 'Y', algorithms: ["F R U' R' U' R U R' F' R U R' U' R' F R F'"] },
  { id: 'pll/z', name: 'Z', algorithms: ["M' U M2 U M2 U M' U2 M2 U'"] },
];

export const ALGORITHM_SETS: readonly AlgorithmSet[] = [
  {
    id: 'oll-2look',
    // ZZ orients the edges first, so its last layer never needs the edge step.
    methods: ['cfop'],
    level: 'intermediate',
    picture: 'orientation',
    cases: [
      { id: 'oll/line', name: 'Line', algorithms: ["F R U R' U' F'"], edgesOnly: true },
      { id: 'oll/angle', name: 'Angle', algorithms: ["f R U R' U' f'"], edgesOnly: true },
      {
        id: 'oll/dot',
        name: 'Dot',
        algorithms: ["F R U R' U' F' f R U R' U' f'"],
        edgesOnly: true,
      },
      { id: 'oll/sune', name: 'Sune', algorithms: ["R U R' U R U2 R'"] },
      { id: 'oll/antisune', name: 'Antisune', algorithms: ["R U2 R' U' R U' R'"] },
      { id: 'oll/h', name: 'H', algorithms: ["R U R' U R U' R' U R U2 R'"] },
      { id: 'oll/pi', name: 'Pi', algorithms: ["R U2 R2 U' R2 U' R2 U2 R"] },
      { id: 'oll/headlights', name: 'Headlights', algorithms: ["R2 D R' U2 R D' R' U2 R'"] },
      { id: 'oll/chameleon', name: 'Chameleon', algorithms: ["r U R' U' r' F R F'"] },
      { id: 'oll/bowtie', name: 'Bowtie', algorithms: ["F' r U R' U' r' F R"] },
    ],
  },
  {
    id: 'pll-2look',
    methods: ['cfop', 'zz'],
    level: 'intermediate',
    picture: 'permutation',
    // Corners first, then edges: the order the two steps are learnt in.
    cases: ['pll/t', 'pll/y', 'pll/ua', 'pll/ub', 'pll/h', 'pll/z'].map(
      (id) => PLL.find((each) => each.id === id) as TrainerCase,
    ),
  },
  { id: 'pll', methods: ['cfop', 'zz'], level: 'advanced', picture: 'permutation', cases: PLL },
];

export function algorithmSet(id: AlgorithmSetId): AlgorithmSet {
  return ALGORITHM_SETS.find((set) => set.id === id) as AlgorithmSet;
}
