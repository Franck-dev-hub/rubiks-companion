import { AlgorithmSetId } from '../../../core/drill';
import { SolvingMethod } from '../../../shared/training/solving-method';

// What to work on, by method and by time. Each choice and its sources: docs/product/path-advice.md.

export type WorkId =
  | 'alone'
  | 'soft-turns'
  | 'oll2'
  | 'pll2'
  | 'f2l'
  | 'planned'
  | 'f2l-sure'
  | 'pll10'
  | 'pll21'
  | 'short-cross'
  | 'rotations'
  | 'ahead'
  | 'oll57'
  | 'pauses'
  | 'first-pair'
  | 'join'
  | 'x-cross'
  | 'second-pair'
  | 'every-pair'
  | 'chain'
  | 'two-pairs'
  | 'pseudo'
  | 'whole-f2l'
  | 'zbll'
  | 'beyond'
  | 'unwritten'
  | 'roux-alone'
  | 'roux-sb'
  | 'roux-cmll2'
  | 'roux-start'
  | 'roux-cmll'
  | 'roux-square'
  | 'roux-eolr'
  | 'roux-fb'
  | 'roux-short'
  | 'roux-flow'
  | 'zz-alone'
  | 'zz-eo'
  | 'zz-plan'
  | 'zz-eocross'
  | 'zz-pair'
  | 'zz-short'
  | 'zz-flow'
  | 'petrus-alone'
  | 'petrus-eo'
  | 'petrus-f2l'
  | 'petrus-block'
  | 'petrus-top'
  | 'petrus-corner'
  | 'petrus-plan'
  | 'petrus-next';

export interface Goal {
  // Hundredths of a second, as every time of the path.
  time: number;
  // The one thing that pays the most to get there. Null where no advice is written yet.
  work: WorkId | null;
  // Where to train it, when the trainer holds it.
  set: AlgorithmSetId | null;
}

const goal = (seconds: number, work: WorkId, set: AlgorithmSetId | null = null): Goal => ({
  time: seconds * 100,
  work,
  set,
});

const CFOP: readonly Goal[] = [
  goal(180, 'alone'),
  goal(120, 'alone'),
  goal(105, 'soft-turns'),
  goal(90, 'oll2', 'oll-2look'),
  goal(75, 'pll2', 'pll-2look'),
  goal(60, 'f2l', 'f2l'),
  goal(55, 'f2l', 'f2l'),
  goal(50, 'planned', 'cross'),
  goal(45, 'f2l-sure', 'f2l'),
  goal(40, 'pll10', 'pll'),
  goal(35, 'pll21', 'pll'),
  goal(30, 'short-cross', 'cross'),
  goal(25, 'rotations', 'f2l'),
  goal(20, 'ahead', 'f2l'),
  goal(17, 'oll57', 'oll'),
  goal(15, 'pauses'),
  goal(13, 'first-pair', 'cross'),
  goal(12, 'join', 'f2l'),
  goal(11, 'x-cross', 'cross'),
  goal(10, 'second-pair', 'f2l'),
  goal(9, 'every-pair'),
  goal(8, 'chain', 'oll'),
  goal(7, 'two-pairs'),
  goal(6, 'pseudo'),
  goal(5, 'whole-f2l', 'f2l'),
  goal(4, 'zbll'),
  goal(3, 'beyond'),
  goal(2, 'beyond'),
  goal(1, 'beyond'),
];

// The sources give the order, and only 30 and 20 seconds as times.
const ROUX: readonly Goal[] = [
  goal(180, 'roux-alone'),
  goal(120, 'roux-alone'),
  goal(90, 'soft-turns'),
  goal(60, 'roux-sb'),
  goal(45, 'roux-cmll2'),
  goal(30, 'roux-start'),
  goal(20, 'roux-cmll'),
  goal(17, 'roux-square'),
  goal(15, 'roux-eolr'),
  goal(12, 'roux-fb'),
  goal(10, 'roux-short'),
  goal(8, 'roux-flow'),
  goal(7, 'unwritten'),
  goal(6, 'unwritten'),
  goal(5, 'unwritten'),
  goal(4, 'unwritten'),
  goal(3, 'beyond'),
  goal(2, 'beyond'),
  goal(1, 'beyond'),
];

const ZZ: readonly Goal[] = [
  goal(180, 'zz-alone'),
  goal(120, 'zz-alone'),
  goal(90, 'soft-turns'),
  goal(75, 'oll2', 'oll-2look'),
  goal(60, 'pll2', 'pll-2look'),
  goal(45, 'zz-eo'),
  goal(30, 'pll21', 'pll'),
  goal(20, 'zz-plan'),
  goal(15, 'zz-eocross'),
  goal(12, 'zz-pair'),
  goal(10, 'zz-short'),
  goal(8, 'zz-flow'),
  goal(7, 'unwritten'),
  goal(6, 'unwritten'),
  goal(5, 'unwritten'),
  goal(4, 'unwritten'),
  goal(3, 'beyond'),
  goal(2, 'beyond'),
  goal(1, 'beyond'),
];

// The order is Lars Petrus's own. No source gives a time: all of them are ours.
const PETRUS: readonly Goal[] = [
  goal(180, 'petrus-alone'),
  goal(120, 'petrus-alone'),
  goal(90, 'soft-turns'),
  goal(75, 'petrus-eo'),
  goal(60, 'petrus-f2l'),
  goal(45, 'petrus-block'),
  goal(30, 'petrus-top'),
  goal(20, 'petrus-corner'),
  goal(15, 'petrus-plan'),
  goal(12, 'petrus-next'),
  goal(10, 'unwritten'),
  goal(8, 'unwritten'),
  goal(7, 'unwritten'),
  goal(6, 'unwritten'),
  goal(5, 'unwritten'),
  goal(4, 'unwritten'),
  goal(3, 'beyond'),
  goal(2, 'beyond'),
  goal(1, 'beyond'),
];

// Layer by layer leads to CFOP: the same steps, seen earlier.
export const ADVICE: Record<SolvingMethod, readonly Goal[]> = {
  lbl: CFOP,
  cfop: CFOP,
  zz: ZZ,
  roux: ROUX,
  petrus: PETRUS,
};

// The goals that add cases. The others change how the known ones are done.
const LEARNING: readonly WorkId[] = ['oll2', 'pll2', 'pll10', 'pll21', 'oll57'];

// The set whose cases the goal asks to learn.
export function setToLearn({ work, set }: Goal): AlgorithmSetId | null {
  return work !== null && LEARNING.includes(work) ? set : null;
}
