import { ALGORITHM_SETS, AlgorithmSet, TrainerCase } from './algorithm-sets';
import { CaseProgress } from './leitner';

export type ProgressFilter = 'all' | 'due' | 'learning' | 'new';

export interface FoundCase {
  trainerCase: TrainerCase;
  sets: AlgorithmSet[];
}

// "T p", "t-perm" and "TPerm" all find the T-perm.
export function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function caseLabel(trainerCase: TrainerCase): string {
  return trainerCase.id.startsWith('pll/') ? `${trainerCase.name}-perm` : trainerCase.name;
}

export function matchesFilter(progress: CaseProgress, filter: ProgressFilter): boolean {
  switch (filter) {
    case 'due':
      return progress.due;
    case 'learning':
      return progress.state === 'learning';
    case 'new':
      return progress.state === 'new';
    default:
      return true;
  }
}

export function findCases(query: string): FoundCase[] {
  const wanted = normalise(query);
  if (wanted === '') {
    return [];
  }
  const found = new Map<string, FoundCase>();
  for (const set of ALGORITHM_SETS) {
    for (const trainerCase of set.cases) {
      if (!normalise(caseLabel(trainerCase)).startsWith(wanted)) {
        continue;
      }
      const entry = found.get(trainerCase.id) ?? { trainerCase, sets: [] };
      entry.sets.push(set);
      found.set(trainerCase.id, entry);
    }
  }

  return [...found.values()];
}

// A case shared by sets is drilled in the largest: its average is the fairer target.
export function homeSet(caseId: string): AlgorithmSet {
  return ALGORITHM_SETS.filter((set) => set.cases.some((each) => each.id === caseId)).sort(
    (a, b) => b.cases.length - a.cases.length,
  )[0];
}
