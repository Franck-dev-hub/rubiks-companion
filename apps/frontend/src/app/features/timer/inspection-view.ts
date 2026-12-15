import { INSPECTION_LIMIT_MS, INSPECTION_MS } from './timer-machine';

export type InspectionStage = 'inspecting' | 'plus-two' | 'dnf';

export interface InspectionView {
  stage: InspectionStage;
  // Shown with the countdown only.
  secondsLeft: number | null;
  // The last call a WCA judge would have made, shown without the countdown.
  call: 8 | 12 | null;
  // Share of the 17 seconds spent, for the bar under the countdown.
  progress: number;
}

export function inspectionView(elapsedMs: number, countdown: boolean): InspectionView {
  const progress = Math.min(Math.max(elapsedMs, 0) / INSPECTION_LIMIT_MS, 1);

  if (elapsedMs >= INSPECTION_LIMIT_MS) {
    return { stage: 'dnf', secondsLeft: null, call: null, progress };
  }
  if (elapsedMs >= INSPECTION_MS) {
    return { stage: 'plus-two', secondsLeft: null, call: null, progress };
  }
  if (countdown) {
    const secondsLeft = Math.ceil((INSPECTION_MS - elapsedMs) / 1000);

    return { stage: 'inspecting', secondsLeft, call: null, progress };
  }

  return { stage: 'inspecting', secondsLeft: null, call: callAt(elapsedMs), progress };
}

function callAt(elapsedMs: number): 8 | 12 | null {
  if (elapsedMs >= 12_000) {
    return 12;
  }

  return elapsedMs >= 8_000 ? 8 : null;
}
