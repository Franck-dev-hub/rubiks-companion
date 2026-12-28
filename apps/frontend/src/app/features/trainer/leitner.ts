import { CaseState, LearningState } from '../../core/case-state';
import { Drill, drillTime } from '../../core/drill';

// Days before a case comes back, by box: see docs/architecture/spaced-repetition.md.
export const BOX_DELAYS_DAYS = [0, 1, 3, 7, 21] as const;
export const TOP_BOX = BOX_DELAYS_DAYS.length - 1;
// Below this many timed drills on a set, its average says little: every drill not failed moves up.
export const TARGET_MIN_DRILLS = 3;
export const TARGET_DRILLS = 12;

export interface CaseProgress {
  box: number;
  state: LearningState;
  due: boolean;
  // Null for a case never drilled.
  dueAt: number | null;
  averageMs: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Replayed from the drills each time, so new delays or rules apply to past drills without a migration.
// Only the first drill of a day moves a case: several in a row are practice, not days of memory.
export function progressByCase(
  drills: readonly Drill[],
  now: number,
  states: readonly CaseState[] = [],
): Map<string, CaseProgress> {
  const live = drills
    .filter((drill) => drill.deletedAt === null)
    .sort((a, b) => a.createdAt - b.createdAt);
  const boxes = new Map<string, number>();
  const last = new Map<string, number>();
  const times = new Map<string, number[]>();
  const groupTimes = new Map<string, number[]>();
  const movedOn = new Map<string, number>();
  const byHand = new Map(
    states.filter((each) => each.deletedAt === null).map((each) => [each.id, each]),
  );
  for (const { id, state, updatedAt } of byHand.values()) {
    if (state !== 'new') {
      boxes.set(id, state === 'known' ? TOP_BOX : 1);
      last.set(id, updatedAt);
    }
  }

  for (const drill of live) {
    const previous = groupTimes.get(targetGroup(drill)) ?? [];
    const target =
      previous.length < TARGET_MIN_DRILLS ? null : mean(previous.slice(-TARGET_DRILLS));
    const day = startOfDay(drill.createdAt);
    const afterHand = drill.createdAt > (byHand.get(drill.caseId)?.updatedAt ?? -Infinity);
    if (afterHand && movedOn.get(drill.caseId) !== day) {
      const passed = !drill.failed && (target === null || drillTime(drill) <= target);
      const box = boxes.get(drill.caseId) ?? 0;
      boxes.set(drill.caseId, passed ? Math.min(box + 1, TOP_BOX) : 1);
      last.set(drill.caseId, drill.createdAt);
      movedOn.set(drill.caseId, day);
    }
    if (!drill.failed) {
      groupTimes.set(targetGroup(drill), [...previous, drillTime(drill)]);
      times.set(drill.caseId, [...(times.get(drill.caseId) ?? []), drillTime(drill)]);
    }
  }

  const progress = new Map<string, CaseProgress>();
  for (const [caseId, box] of boxes) {
    const dueAt = startOfDay(last.get(caseId)!) + BOX_DELAYS_DAYS[box] * DAY_MS;
    const caseTimes = times.get(caseId) ?? [];
    progress.set(caseId, {
      box,
      state: box >= 3 ? 'known' : 'learning',
      due: dueAt <= now,
      dueAt,
      averageMs: caseTimes.length > 0 ? mean(caseTimes.slice(-TARGET_DRILLS)) : null,
    });
  }

  return progress;
}

// A cross of six moves takes longer than one of two: each is measured against itself.
function targetGroup({ setId, caseId }: Pick<Drill, 'setId' | 'caseId'>): string {
  return setId === 'cross' ? caseId : setId;
}

export const NEW_CASE: CaseProgress = {
  box: 0,
  state: 'new',
  due: false,
  dueAt: null,
  averageMs: null,
};

export function targetMs(
  drills: readonly Drill[],
  drilled: Pick<Drill, 'setId' | 'caseId'>,
): number | null {
  const group = targetGroup(drilled);
  const times = drills
    .filter((drill) => drill.deletedAt === null && targetGroup(drill) === group && !drill.failed)
    .sort((a, b) => a.createdAt - b.createdAt)
    .map(drillTime);

  return times.length < TARGET_MIN_DRILLS ? null : mean(times.slice(-TARGET_DRILLS));
}

// Over the same drills as the average shown on the set.
export function caseAverages(
  drills: readonly Drill[],
  caseId: string,
): { recognitionMs: number; executionMs: number } | null {
  const counted = drills
    .filter((drill) => drill.deletedAt === null && drill.caseId === caseId && !drill.failed)
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(-TARGET_DRILLS);

  return counted.length === 0
    ? null
    : {
        recognitionMs: mean(counted.map((drill) => drill.recognitionMs)),
        executionMs: mean(counted.map((drill) => drill.executionMs)),
      };
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// A case drilled in the evening is due the next morning, not 24 hours later.
function startOfDay(at: number): number {
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);

  return day.getTime();
}
