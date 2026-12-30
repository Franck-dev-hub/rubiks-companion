import { ALGORITHM_SETS, AlgorithmSet, TrainerCase } from '../../shared/training/algorithm-sets';
import { CaseProgress } from '../../shared/training/leitner';

export type ProgressFilter = 'all' | 'known' | 'due' | 'learning' | 'new';

export const PROGRESS_FILTERS: readonly ProgressFilter[] = [
  'all',
  'known',
  'due',
  'learning',
  'new',
];

// From an address, where anything can be written.
export function filterNamed(name: string | undefined): ProgressFilter {
  return PROGRESS_FILTERS.find((each) => each === name) ?? 'all';
}

export interface FoundCase {
  trainerCase: TrainerCase;
  sets: AlgorithmSet[];
}

// "T p", "t-perm" and "TPerm" all find the T-perm.
export function normalise(text: string): string {
  return text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function words(text: string): string[] {
  return text
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalise)
    .filter((word) => word !== '');
}

// From the start of a word: "perm" finds the T-perm, "e" does not find every name with an e.
function startsAWord(text: string, wanted: string): boolean {
  const parts = words(text);

  return parts.some((_, index) => parts.slice(index).join('').startsWith(wanted));
}

// In any order, the set included: "perm T" and "PLL T".
function hasEveryWord(text: string, query: string): boolean {
  const parts = words(text);
  const wanted = words(query);

  return wanted.length > 1 && wanted.every((word) => parts.some((part) => part.startsWith(word)));
}

export function matchesFilter(progress: CaseProgress, filter: ProgressFilter): boolean {
  switch (filter) {
    case 'due':
      return progress.due;
    case 'all':
      return true;
    default:
      return progress.state === filter;
  }
}

export type FilterCounts = Record<ProgressFilter, number>;

export function countByFilter(progress: readonly CaseProgress[]): FilterCounts {
  return Object.fromEntries(
    PROGRESS_FILTERS.map((filter) => [
      filter,
      progress.filter((each) => matchesFilter(each, filter)).length,
    ]),
  ) as FilterCounts;
}

export function findCases(
  query: string,
  labelOf: (trainerCase: TrainerCase) => string,
  setNameOf: (set: AlgorithmSet) => string,
): FoundCase[] {
  const wanted = normalise(query);
  if (wanted === '') {
    return [];
  }
  const named = new Map<string, FoundCase>();
  const bySet = new Map<string, FoundCase>();
  for (const set of ALGORITHM_SETS) {
    for (const trainerCase of set.cases) {
      const names = `${labelOf(trainerCase)} ${trainerCase.alias ?? ''}`;
      const isNamed = startsAWord(names, wanted);
      if (!isNamed && !hasEveryWord(`${names} ${setNameOf(set)}`, query)) {
        continue;
      }
      const found = isNamed ? named : bySet;
      const entry = found.get(trainerCase.id) ?? { trainerCase, sets: [] };
      entry.sets.push(set);
      found.set(trainerCase.id, entry);
    }
  }

  // The name of a case says more than the name of its set.
  return [...named.values(), ...bySet.values()];
}

// A case shared by sets is drilled in the largest: its average is the fairer target.
export function homeSet(caseId: string): AlgorithmSet {
  return ALGORITHM_SETS.filter((set) => set.cases.some((each) => each.id === caseId)).sort(
    (a, b) => b.cases.length - a.cases.length,
  )[0];
}
