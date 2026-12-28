import { TrainerCase } from '../trainer-case';

export const PLL: TrainerCase[] = [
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
