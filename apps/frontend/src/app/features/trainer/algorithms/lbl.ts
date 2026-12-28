import { TrainerCase } from '../trainer-case';
import { YELLOW_CROSS } from './oll';

// Layer by layer: few short moves, each repeated until the piece is home.
export const FIRST_LAYER_CORNERS: TrainerCase[] = [
  { id: 'lbl/corner-front', name: 'corner-front', translated: true, algorithms: ["F' U' F"] },
  { id: 'lbl/corner-right', name: 'corner-right', translated: true, algorithms: ["R U R'"] },
  { id: 'lbl/corner-up', name: 'corner-up', translated: true, algorithms: ["R U2 R' U' R U R'"] },
  {
    id: 'lbl/corner-turned-right',
    name: 'corner-turned-right',
    translated: true,
    algorithms: ["F' U F U' F' U F"],
  },
  {
    id: 'lbl/corner-turned-front',
    name: 'corner-turned-front',
    translated: true,
    algorithms: ["R U' R' U R U' R'"],
  },
];

export const SECOND_LAYER_EDGES: TrainerCase[] = [
  {
    id: 'lbl/edge-right',
    name: 'edge-right',
    translated: true,
    algorithms: ["U R U' R' U' F' U F"],
  },
  { id: 'lbl/edge-left', name: 'edge-left', translated: true, algorithms: ["U' F' U F U R U' R'"] },
  {
    id: 'lbl/edge-flipped',
    name: 'edge-flipped',
    translated: true,
    algorithms: ["U R U' R' U' F' U F U' R U' R' U' F' U F"],
  },
];

// In the order they are done: the cross, its edges, the corners in place, the corners turned.
export const LAST_LAYER: TrainerCase[] = [
  ...YELLOW_CROSS,
  {
    id: 'lbl/edges-adjacent',
    name: 'edges-adjacent',
    translated: true,
    algorithms: ["R U R' U R U2 R' U"],
    edgesOnly: true,
  },
  {
    id: 'lbl/edges-opposite',
    name: 'edges-opposite',
    translated: true,
    algorithms: ["R U R' U R U2 R' U' R U R' U R U2 R'"],
    edgesOnly: true,
  },
  { id: 'lbl/corners-a', name: 'corners-a', translated: true, algorithms: ["U R U' L' U R' U' L"] },
  { id: 'lbl/corners-b', name: 'corners-b', translated: true, algorithms: ["U' L' U R U' L U R'"] },
  {
    id: 'lbl/corners-swap',
    name: 'corners-swap',
    translated: true,
    algorithms: ["U R U' L' U R' U' L U2 R U' L' U R' U' L U'"],
  },
  {
    id: 'lbl/twist-two',
    name: 'twist-two',
    translated: true,
    algorithms: ["R' D' R D R' D' R D U R' D' R D R' D' R D R' D' R D R' D' R D U'"],
    picture: 'orientation',
  },
  {
    id: 'lbl/twist-opposite',
    name: 'twist-opposite',
    translated: true,
    algorithms: ["R' D' R D R' D' R D U2 R' D' R D R' D' R D R' D' R D R' D' R D U2"],
    picture: 'orientation',
  },
  {
    id: 'lbl/twist-three',
    name: 'twist-three',
    translated: true,
    algorithms: ["R' D' R D R' D' R D U R' D' R D R' D' R D U R' D' R D R' D' R D U2"],
    picture: 'orientation',
  },
];
