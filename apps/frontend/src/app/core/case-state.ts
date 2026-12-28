export type LearningState = 'new' | 'learning' | 'known';

// A case's state set by hand: the drills before it no longer move it. Same sync shape as a solve.
export interface CaseState {
  // The case's id: a case holds one.
  id: string;
  state: LearningState;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}
