import { TrainerCase } from '../trainer-case';

// The edge step ignores the corners.
export const YELLOW_CROSS: TrainerCase[] = [
  { id: 'oll/dot', name: 'Dot', algorithms: ["F R U R' U' F' f R U R' U' f'"] },
  { id: 'oll/angle', name: 'Angle', algorithms: ["f R U R' U' f'"] },
  { id: 'oll/line', name: 'Line', algorithms: ["F R U R' U' F'"] },
].map((each) => ({ ...each, picture: 'orientation', edgesOnly: true }));

// The seven cases left once the yellow cross is made, with their number in the full OLL.
export const CORNER_CASES: TrainerCase[] = [
  { id: 'oll/sune', name: 'Sune', alias: 'OLL 27', algorithms: ["R U R' U R U2 R'"] },
  { id: 'oll/antisune', name: 'Antisune', alias: 'OLL 26', algorithms: ["R U2 R' U' R U' R'"] },
  { id: 'oll/h', name: 'H', alias: 'OLL 21', algorithms: ["R U R' U R U' R' U R U2 R'"] },
  { id: 'oll/pi', name: 'Pi', alias: 'OLL 22', algorithms: ["R U2 R2 U' R2 U' R2 U2 R"] },
  {
    id: 'oll/headlights',
    name: 'Headlights',
    alias: 'OLL 23',
    algorithms: ["R2 D R' U2 R D' R' U2 R'"],
  },
  { id: 'oll/chameleon', name: 'Chameleon', alias: 'OLL 24', algorithms: ["r U R' U' r' F R F'"] },
  { id: 'oll/bowtie', name: 'Bowtie', alias: 'OLL 25', algorithms: ["F' r U R' U' r' F R"] },
];

// Numbered as every cuber does: 1 to 4 and 17 to 20 have no yellow edge on top, 21 to 27 have the cross.
const OTHERS: readonly [number, string][] = [
  [1, "R U2 R2 F R F' U2 R' F R F'"],
  [2, "F R U R' U' F' f R U R' U' f'"],
  [3, "f R U R' U' f' U' F R U R' U' F'"],
  [4, "f R U R' U' f' U F R U R' U' F'"],
  [5, "r' U2 R U R' U r"],
  [6, "r U2 R' U' R U' r'"],
  [7, "r U R' U R U2 r'"],
  [8, "r' U' R U' R' U2 r"],
  [9, "R U R' U' R' F R2 U R' U' F'"],
  [10, "R U R' U R' F R F' R U2 R'"],
  [11, "r U R' U R' F R F' R U2 r'"],
  [12, "F R U R' U' F' U F R U R' U' F'"],
  [13, "F U R U' R2 F' R U R U' R'"],
  [14, "R' F R U R' F' R F U' F'"],
  [15, "r' U' r R' U' R U r' U r"],
  [16, "r U r' R U R' U' r U' r'"],
  [17, "R U R' U R' F R F' U2 R' F R F'"],
  [18, "r U R' U R U2 r2 U' R U' R' U2 r"],
  [19, "M U R U R' U' M' R' F R F'"],
  [20, "M U R U R' U' M2 U R U' r'"],
  [28, "r U R' U' r' R U R U' R'"],
  [29, "R U R' U' R U' R' F' U' F R U R'"],
  [30, "F R' F R2 U' R' U' R U R' F2"],
  [31, "R' U' F U R U' R' F' R"],
  [32, "L U F' U' L' U L F L'"],
  [33, "R U R' U' R' F R F'"],
  [34, "R U R2 U' R' F R U R U' F'"],
  [35, "R U2 R2 F R F' R U2 R'"],
  [36, "L' U' L U' L' U L U L F' L' F"],
  [37, "F R' F' R U R U' R'"],
  [38, "R U R' U R U' R' U' R' F R F'"],
  [39, "L F' L' U' L U F U' L'"],
  [40, "R' F R U R' U' F' U R"],
  [41, "R U R' U R U2 R' F R U R' U' F'"],
  [42, "R' U' R U' R' U2 R F R U R' U' F'"],
  [43, "F' U' L' U L F"],
  [44, "F U R U' R' F'"],
  [45, "F R U R' U' F'"],
  [46, "R' U' R' F R F' U R"],
  [47, "R' U' R' F R F' R' F R F' U R"],
  [48, "F R U R' U' R U R' U' F'"],
  [49, "r U' r2 U r2 U r2 U' r"],
  [50, "r' U r2 U' r2 U' r2 U r'"],
  [51, "F U R U' R' U R U' R' F'"],
  [52, "R U R' U R U' B U' B' R'"],
  [53, "r' U' R U' R' U R U' R' U2 r"],
  [54, "r U R' U R U' R' U R U2 r'"],
  [55, "R' F R U R U' R2 F' R2 U' R' U R U R'"],
  [56, "r' U' r U' R' U R U' R' U R r' U r"],
  [57, "R U R' U' M' U R U' r'"],
];

const numberOf = (trainerCase: TrainerCase): number =>
  Number((trainerCase.alias ?? trainerCase.name).slice(4));

export const OLL: TrainerCase[] = [
  ...CORNER_CASES,
  ...OTHERS.map(([number, algorithm]) => ({
    id: `oll/${number}`,
    name: `OLL ${number}`,
    algorithms: [algorithm],
  })),
].sort((a, b) => numberOf(a) - numberOf(b));
