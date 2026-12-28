import { TrainerCase } from '../trainer-case';

// No algorithm to learn: each case is a number of moves, with one example. A drill draws a new one.
const EXAMPLES = [
  'R',
  "F2 R'",
  "L2 R' F'",
  "L' B' F R'",
  "B2 R2 F2 R F'",
  "R' F B L D' F",
  "B D L' F' R' D2 F",
];

export const CROSS: TrainerCase[] = EXAMPLES.map((algorithm, index) => ({
  id: `cross/${index + 1}`,
  name: `cross-${index + 1}`,
  translated: true,
  algorithms: [algorithm],
}));
