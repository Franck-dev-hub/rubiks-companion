export type AlgorithmSetId =
  | 'cross'
  | 'lbl-first-layer'
  | 'lbl-second-layer'
  | 'lbl-last-layer'
  | 'f2l'
  | 'oll-2look'
  | 'pll-2look'
  | 'oll'
  | 'pll';

// Same sync shape as a solve, so stage 5 sends drills the same way.
export interface Drill {
  id: string;
  caseId: string;
  // The set being drilled: its own average is the target time.
  setId: AlgorithmSetId;
  recognitionMs: number;
  executionMs: number;
  // The user said they set up or solved the wrong case: the time means nothing.
  failed: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export function drillTime(drill: Drill): number {
  return drill.recognitionMs + drill.executionMs;
}
