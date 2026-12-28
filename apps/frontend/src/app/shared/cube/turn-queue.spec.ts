import { TurnQueue } from './turn-queue';

describe('TurnQueue', () => {
  let reduced = false;

  beforeEach(() => {
    reduced = false;
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    vi.stubGlobal('matchMedia', () => ({ matches: reduced }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function setUp() {
    const queue = new TurnQueue();
    const log: string[] = [];
    const parts: number[] = [];
    const add = (name: string) =>
      queue.add({
        durationMs: 400,
        frame: (part) => parts.push(part),
        done: () => log.push(name),
      });

    return { queue, log, parts, add };
  }

  it('hurries the turn under way when another waits, and never starts it over', () => {
    const { log, parts, add } = setUp();
    add('first');
    vi.advanceTimersByTime(200);
    const reached = parts.at(-1)!;
    expect(reached).toBeGreaterThan(0.3);

    add('second');
    vi.advanceTimersByTime(40);
    expect(log).toEqual([]);
    expect(parts.at(-1)).toBeGreaterThan(reached);
    // 200 ms were left, less than 100 at three times the speed.
    vi.advanceTimersByTime(60);
    expect(log).toEqual(['first']);
    vi.advanceTimersByTime(450);
    expect(log).toEqual(['first', 'second']);
  });

  it('plays again after it stood idle', () => {
    const { queue, log, add } = setUp();
    add('first');
    vi.advanceTimersByTime(500);
    expect(queue.idle).toBe(true);
    vi.advanceTimersByTime(5000);

    add('second');
    vi.advanceTimersByTime(200);
    expect(log).toEqual(['first']);
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['first', 'second']);
  });

  it('jumps to the end of every turn, or drops them', () => {
    const { queue, log, add } = setUp();
    add('first');
    add('second');
    queue.finish();
    expect(log).toEqual(['first', 'second']);

    add('third');
    queue.clear();
    vi.advanceTimersByTime(1000);
    expect(log).toEqual(['first', 'second']);
  });

  it('plays nothing for who asks for less motion', () => {
    reduced = true;
    const { log, parts, add } = setUp();
    add('first');

    expect(log).toEqual(['first']);
    expect(parts).toEqual([]);
  });
});
