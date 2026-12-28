export const ALGORITHM_SET_IDS = [
  'cross',
  'lbl-first-layer',
  'lbl-second-layer',
  // Split into the four below: older drills and backups still hold it.
  'lbl-last-layer',
  'lbl-yellow-cross',
  'lbl-yellow-edges',
  'lbl-corners-placed',
  'lbl-corners-turned',
  'f2l',
  'oll-2look',
  'pll-2look',
  'oll',
  'pll',
] as const;

export type AlgorithmSetId = (typeof ALGORITHM_SET_IDS)[number];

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
