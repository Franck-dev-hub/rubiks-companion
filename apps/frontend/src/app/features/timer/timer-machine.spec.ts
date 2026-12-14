import {
  ARMING_DELAY_MS,
  INITIAL_TIMER_STATE,
  TimerEvent,
  TimerState,
  Transition,
  inspectionPenalty,
  isArmed,
  transition,
} from './timer-machine';

function run(events: TimerEvent[], withInspection = false): Transition {
  return events.reduce<Transition>(
    (current, event) => transition(current.state, event, withInspection),
    { state: INITIAL_TIMER_STATE, finished: null },
  );
}

const press = (at: number): TimerEvent => ({ type: 'press', at });
const release = (at: number): TimerEvent => ({ type: 'release', at });

describe('manual timer without inspection', () => {
  it('arms only after the hold delay', () => {
    const { state } = run([press(1_000)]);

    expect(isArmed(state, 1_000 + ARMING_DELAY_MS - 1)).toBe(false);
    expect(isArmed(state, 1_000 + ARMING_DELAY_MS)).toBe(true);
  });

  it('goes back to idle on a short tap', () => {
    expect(run([press(1_000), release(1_100)]).state).toEqual(INITIAL_TIMER_STATE);
  });

  it('starts on release and stops on the next press', () => {
    const result = run([press(1_000), release(1_500), press(13_840)]);

    expect(result.finished).toEqual({ timeMs: 12_340, penalty: 'none' });
    expect(result.state.phase).toBe('stopped');
  });

  it('ignores the release of the stopping press', () => {
    const { state } = run([press(1_000), release(1_500), press(5_000), release(5_100)]);

    expect(state).toEqual({
      phase: 'stopped',
      timeMs: 3_500,
      penalty: 'none',
      awaitingRelease: false,
    });
  });

  it('starts a new cycle after a stop', () => {
    const { state } = run([
      press(1_000),
      release(1_500),
      press(5_000),
      release(5_100),
      press(6_000),
    ]);

    expect(state).toEqual({ phase: 'holding', since: 6_000, inspectionStart: null });
  });

  it('does not stop on cancel while running', () => {
    const { state } = run([press(1_000), release(1_500), { type: 'cancel' }]);

    expect(state.phase).toBe('running');
  });
});

describe('manual timer with inspection', () => {
  it('starts the inspection on the first press, then needs a release', () => {
    const { state } = run([press(0), press(100)], true);

    expect(state).toEqual({ phase: 'inspecting', inspectionStart: 0, awaitingRelease: true });
  });

  it('holds then starts during the inspection', () => {
    const result = run([press(0), release(200), press(8_000), release(8_500), press(20_500)], true);

    expect(result.finished).toEqual({ timeMs: 12_000, penalty: 'none' });
  });

  it('returns to the inspection on a short tap', () => {
    const { state } = run([press(0), release(200), press(8_000), release(8_100)], true);

    expect(state).toEqual({ phase: 'inspecting', inspectionStart: 0, awaitingRelease: false });
  });

  it('gives +2 for a start from 15 seconds', () => {
    const result = run(
      [press(0), release(200), press(15_000), release(16_000), press(26_000)],
      true,
    );

    expect(result.finished?.penalty).toBe('+2');
  });

  it('cancels the inspection back to idle', () => {
    const { state } = run([press(0), release(200), { type: 'cancel' }], true);

    expect(state).toEqual<TimerState>(INITIAL_TIMER_STATE);
  });
});

describe('inspectionPenalty', () => {
  it.each([
    [14_999, 'none'],
    [15_000, '+2'],
    [16_999, '+2'],
    [17_000, 'DNF'],
  ])('gives %i ms the penalty %s', (inspectionMs, penalty) => {
    expect(inspectionPenalty(inspectionMs)).toBe(penalty);
  });
});
