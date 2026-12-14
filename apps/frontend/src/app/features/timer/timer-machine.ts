import { Penalty } from '../solves/solve';

// Hold time before a release starts the timer, so a short tap starts nothing.
export const ARMING_DELAY_MS = 300;
export const INSPECTION_MS = 15_000;
// WCA Regulations A4d1 and A4d2: a start at 15.00 seconds costs +2, at 17.00 it is a DNF.
export const INSPECTION_LIMIT_MS = 17_000;

export type TimerState =
  | { phase: 'idle' }
  | { phase: 'inspecting'; inspectionStart: number; awaitingRelease: boolean }
  | { phase: 'holding'; since: number; inspectionStart: number | null }
  | { phase: 'running'; startedAt: number; penalty: Penalty }
  | { phase: 'stopped'; timeMs: number; penalty: Penalty; awaitingRelease: boolean };

export type TimerEvent =
  { type: 'press'; at: number } | { type: 'release'; at: number } | { type: 'cancel' };

export interface FinishedSolve {
  timeMs: number;
  penalty: Penalty;
}

export interface Transition {
  state: TimerState;
  finished: FinishedSolve | null;
}

export const INITIAL_TIMER_STATE: TimerState = { phase: 'idle' };

export function isArmed(state: TimerState, now: number): boolean {
  return state.phase === 'holding' && now - state.since >= ARMING_DELAY_MS;
}

export function inspectionPenalty(inspectionMs: number): Penalty {
  if (inspectionMs >= INSPECTION_LIMIT_MS) {
    return 'DNF';
  }

  return inspectionMs >= INSPECTION_MS ? '+2' : 'none';
}

export function transition(
  state: TimerState,
  event: TimerEvent,
  withInspection: boolean,
): Transition {
  const next = (nextState: TimerState): Transition => ({ state: nextState, finished: null });

  if (event.type === 'cancel') {
    return state.phase === 'running' ? next(state) : next(INITIAL_TIMER_STATE);
  }

  switch (state.phase) {
    case 'idle':
      return event.type === 'press' ? next(startCycle(event.at, withInspection)) : next(state);

    case 'stopped':
      if (event.type === 'release') {
        return next({ ...state, awaitingRelease: false });
      }

      // The press that stopped the timer must be released before a new cycle.
      return state.awaitingRelease ? next(state) : next(startCycle(event.at, withInspection));

    case 'inspecting':
      if (event.type === 'release') {
        return next({ ...state, awaitingRelease: false });
      }

      return state.awaitingRelease
        ? next(state)
        : next({ phase: 'holding', since: event.at, inspectionStart: state.inspectionStart });

    case 'holding':
      if (event.type === 'press') {
        return next(state);
      }

      if (event.at - state.since < ARMING_DELAY_MS) {
        return next(
          state.inspectionStart === null
            ? INITIAL_TIMER_STATE
            : {
                phase: 'inspecting',
                inspectionStart: state.inspectionStart,
                awaitingRelease: false,
              },
        );
      }

      return next({
        phase: 'running',
        startedAt: event.at,
        penalty:
          state.inspectionStart === null
            ? 'none'
            : inspectionPenalty(event.at - state.inspectionStart),
      });

    case 'running': {
      if (event.type === 'release') {
        return next(state);
      }

      const finished: FinishedSolve = {
        timeMs: Math.round(event.at - state.startedAt),
        penalty: state.penalty,
      };

      return { state: { phase: 'stopped', ...finished, awaitingRelease: true }, finished };
    }
  }
}

function startCycle(at: number, withInspection: boolean): TimerState {
  return withInspection
    ? { phase: 'inspecting', inspectionStart: at, awaitingRelease: true }
    : { phase: 'holding', since: at, inspectionStart: null };
}
