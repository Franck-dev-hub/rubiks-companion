import { Puzzle } from '../cubes/events';

export const SOLVING_METHODS = ['lbl', 'cfop', 'zz', 'roux', 'petrus'] as const;
export type SolvingMethod = (typeof SOLVING_METHODS)[number];

// The methods are those of the 3x3x3: the other puzzles have their own.
export function hasMethods(puzzle: Puzzle): boolean {
  return puzzle === '333';
}
