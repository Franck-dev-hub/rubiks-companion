import { Penalty, SolveMove, TimingSource } from '../../shared/solves/solve';

// Hold time before a release starts the timer, so a short tap starts nothing.
export const ARMING_DELAY_MS = 300;
export const INSPECTION_MS = 15_000;
// WCA Regulations A4d1 and A4d2: a start at 15.00 seconds costs +2, at 17.00 it is a DNF.
export const INSPECTION_LIMIT_MS = 17_000;

export type TimerState =
  | { phase: 'idle' }
  // byCube: the smart cube started the inspection, which then ends on its own at 17 seconds.
  | { phase: 'inspecting'; inspectionStart: number; awaitingRelease: boolean; byCube?: boolean }
  | { phase: 'holding'; since: number; inspectionStart: number | null; byCube?: boolean }
  | { phase: 'running'; startedAt: number; penalty: Penalty; byCube?: boolean }
  | { phase: 'stopped'; timeMs: number; penalty: Penalty; awaitingRelease: boolean };

// The cube's events: inspect on the move that reaches the scramble, start on the next one, stop once solved.
export type CubeEvent =
  | { type: 'inspect'; at: number }
  | { type: 'start'; at: number }
  | { type: 'expire'; at: number }
  // The page times the solve from its moves, on the cube's clock when the cube started it.
  | { type: 'stop'; timeMs: number; moves: SolveMove[] | null };

export type TimerEvent =
  { type: 'press'; at: number } | { type: 'release'; at: number } | { type: 'cancel' } | CubeEvent;

export interface FinishedSolve {
  timeMs: number;
  penalty: Penalty;
  // Set by the cube's events only: the keys and the screen time a manual solve.
  source?: TimingSource;
  moves?: SolveMove[] | null;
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

  if (
    event.type === 'inspect' ||
    event.type === 'start' ||
    event.type === 'expire' ||
    event.type === 'stop'
  ) {
    return fromCube(state, event, withInspection);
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
        : next({
            phase: 'holding',
            since: event.at,
            inspectionStart: state.inspectionStart,
            byCube: state.byCube,
          });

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
                byCube: state.byCube,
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

function fromCube(state: TimerState, event: CubeEvent, withInspection: boolean): Transition {
  const next = (nextState: TimerState): Transition => ({ state: nextState, finished: null });
  const waiting = state.phase === 'idle' || state.phase === 'stopped';

  switch (event.type) {
    case 'inspect':
      return withInspection && waiting
        ? next({
            phase: 'inspecting',
            inspectionStart: event.at,
            awaitingRelease: false,
            byCube: true,
          })
        : next(state);

    case 'start':
      // The first signal starts the timer, even with the space bar held.
      if (state.phase === 'inspecting' || state.phase === 'holding') {
        return next({
          phase: 'running',
          startedAt: event.at,
          penalty:
            state.inspectionStart === null
              ? 'none'
              : inspectionPenalty(event.at - state.inspectionStart),
          byCube: true,
        });
      }

      // With inspection, only an inspection started first lets the cube start the timer.
      return !withInspection && waiting
        ? next({ phase: 'running', startedAt: event.at, penalty: 'none', byCube: true })
        : next(state);

    case 'stop': {
      if (state.phase !== 'running') {
        return next(state);
      }

      // Timed by the cube only from its start to its stop: a hand on either end keeps the device's time.
      const finished: FinishedSolve = {
        timeMs: event.timeMs,
        penalty: state.penalty,
        source: state.byCube === true ? 'smart-cube' : 'manual',
        moves: event.moves,
      };

      // No key is held: the next press starts a new cycle.
      return {
        state: {
          phase: 'stopped',
          timeMs: finished.timeMs,
          penalty: finished.penalty,
          awaitingRelease: false,
        },
        finished,
      };
    }

    case 'expire':
      return (state.phase === 'inspecting' || state.phase === 'holding') &&
        state.byCube === true &&
        state.inspectionStart !== null &&
        event.at - state.inspectionStart >= INSPECTION_LIMIT_MS
        ? {
            state: INITIAL_TIMER_STATE,
            finished: { timeMs: 0, penalty: 'DNF', source: 'smart-cube', moves: [] },
          }
        : next(state);
  }
}

function startCycle(at: number, withInspection: boolean): TimerState {
  return withInspection
    ? { phase: 'inspecting', inspectionStart: at, awaitingRelease: true }
    : { phase: 'holding', since: at, inspectionStart: null };
}
