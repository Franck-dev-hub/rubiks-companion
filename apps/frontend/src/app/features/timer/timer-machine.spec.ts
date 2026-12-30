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

describe('smart cube timer', () => {
  const inspect = (at: number): TimerEvent => ({ type: 'inspect', at });
  const start = (at: number): TimerEvent => ({ type: 'start', at });
  const expire = (at: number): TimerEvent => ({ type: 'expire', at });

  it('starts on the first move without inspection, from idle or after a solve', () => {
    expect(run([start(2_000)]).state).toEqual({
      phase: 'running',
      startedAt: 2_000,
      penalty: 'none',
      byCube: true,
    });
    expect(run([press(0), release(500), press(3_000), release(3_100), start(5_000)]).state).toEqual(
      { phase: 'running', startedAt: 5_000, penalty: 'none', byCube: true },
    );
  });

  it('starts while the space bar is held', () => {
    expect(run([press(1_000), start(1_100)]).state).toEqual({
      phase: 'running',
      startedAt: 1_100,
      penalty: 'none',
      byCube: true,
    });
  });

  it('changes nothing while running', () => {
    const { state } = run([press(0), release(500)]);

    expect(transition(state, start(2_000), false).state).toBe(state);
    expect(transition(state, inspect(2_000), true).state).toBe(state);
    expect(transition(state, expire(30_000), true).state).toBe(state);
  });

  it('inspects only with the inspection on', () => {
    expect(run([inspect(1_000)]).state).toEqual(INITIAL_TIMER_STATE);
    expect(run([inspect(1_000)], true).state).toEqual({
      phase: 'inspecting',
      inspectionStart: 1_000,
      awaitingRelease: false,
      byCube: true,
    });
  });

  it('inspects after a solve, but not during another inspection', () => {
    const afterSolve = [press(0), release(200), press(1_000), release(1_500), press(5_000)];

    expect(run([...afterSolve, release(5_100), inspect(8_000)], true).state).toMatchObject({
      phase: 'inspecting',
      inspectionStart: 8_000,
    });
    expect(run([press(0), inspect(1_000)], true).state).toEqual({
      phase: 'inspecting',
      inspectionStart: 0,
      awaitingRelease: true,
    });
  });

  it('needs an inspection first to start with the inspection on', () => {
    expect(run([start(1_000)], true).state).toEqual(INITIAL_TIMER_STATE);
  });

  it.each([
    [14_999, 'none'],
    [15_000, '+2'],
    [16_999, '+2'],
    [17_000, 'DNF'],
  ])('starts %i ms into the inspection with the penalty %s', (inspectionMs, penalty) => {
    const result = run([inspect(1_000), start(1_000 + inspectionMs), press(20_000)], true);

    expect(result.finished?.penalty).toBe(penalty);
  });

  it('starts from a hold during the inspection, which keeps its origin', () => {
    const held = run([inspect(1_000), press(3_000)], true).state;

    expect(held).toEqual({ phase: 'holding', since: 3_000, inspectionStart: 1_000, byCube: true });
    expect(transition(held, start(3_100), true).state).toEqual({
      phase: 'running',
      startedAt: 3_100,
      penalty: 'none',
      byCube: true,
    });
  });

  it('ends an inspection started by the cube as a DNF at 17 seconds', () => {
    const { state } = run([inspect(1_000)], true);

    expect(transition(state, expire(17_999), true)).toEqual({ state, finished: null });
    const dnf = { timeMs: 0, penalty: 'DNF', source: 'smart-cube', moves: [] };
    expect(transition(state, expire(18_000), true)).toEqual({
      state: INITIAL_TIMER_STATE,
      finished: dnf,
    });
    expect(
      transition(run([inspect(1_000), press(10_000)], true).state, expire(18_000), true),
    ).toEqual({ state: INITIAL_TIMER_STATE, finished: dnf });
  });

  it('never ends an inspection started by hand', () => {
    const { state } = run([press(0), release(200)], true);

    expect(transition(state, expire(30_000), true).state).toBe(state);
  });

  describe('stopped by the solved cube', () => {
    const moves = [
      { move: 'D', atMs: 0 },
      { move: "R'", atMs: 6_543 },
    ];
    const stop: TimerEvent = { type: 'stop', timeMs: 6_543, moves };

    it('records a smart cube solve with its time and moves after a start by the cube', () => {
      const result = run([inspect(1_000), start(16_000), stop], true);

      expect(result.finished).toEqual({
        timeMs: 6_543,
        penalty: '+2',
        source: 'smart-cube',
        moves,
      });
      expect(result.state).toEqual({
        phase: 'stopped',
        timeMs: 6_543,
        penalty: '+2',
        awaitingRelease: false,
      });
    });

    it('records a manual solve after a start by hand, with no key left to release', () => {
      const result = run([press(0), release(500), stop, press(20_000)]);

      expect(result.state.phase).toBe('holding');
      expect(run([press(0), release(500), stop]).finished).toEqual({
        timeMs: 6_543,
        penalty: 'none',
        source: 'manual',
        moves,
      });
    });

    it('stops nothing that does not run', () => {
      expect(run([stop]).finished).toBeNull();
      expect(run([inspect(1_000), stop], true).state.phase).toBe('inspecting');
    });
  });
});
