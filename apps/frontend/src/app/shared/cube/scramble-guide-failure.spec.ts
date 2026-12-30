import { TestBed } from '@angular/core/testing';
import { CUBE_SOLVER, CubeSolver } from './cube-pattern';
import { SOLVED_FACELETS, turn } from './facelets';
import { ScrambleGuide } from './scramble-guide';
import { SmartCubeService } from './smart-cube.service';

describe('ScrambleGuide without a way', () => {
  let solver: ReturnType<typeof vi.fn<CubeSolver>>;
  let cube: SmartCubeService;
  let guide: ScrambleGuide;

  function play(move: string, hostMs = 0): void {
    cube.facelets.update((facelets) => turn(facelets, move));
    cube.moves.next({ move, hostMs, cubeMs: null });
  }

  beforeEach(() => {
    solver = vi.fn<CubeSolver>(async () => ['D2', 'B']);
    TestBed.configureTestingModule({
      providers: [ScrambleGuide, { provide: CUBE_SOLVER, useValue: solver }],
    });
    cube = TestBed.inject(SmartCubeService);
    cube.status.set('connected');
    guide = TestBed.inject(ScrambleGuide);
  });

  describe('failure', () => {
    beforeEach(() => cube.facelets.set(turn(SOLVED_FACELETS, 'F')));

    it('fails when the solver does, and works out again from the cube as it is on retry', async () => {
      solver.mockRejectedValueOnce(new Error('no worker'));
      guide.follow('');
      await vi.waitFor(() => expect(guide.failed()).toBe(true));
      expect(guide.path()).toBeNull();

      cube.facelets.set(turn(turn(SOLVED_FACELETS, 'F'), 'U'));
      guide.retry();
      expect(guide.failed()).toBe(false);
      await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
      expect(solver).toHaveBeenLastCalledWith(turn(turn(SOLVED_FACELETS, 'F'), 'U'), '');
      expect(guide.failed()).toBe(false);
    });

    it('fails again when the retry does', async () => {
      solver.mockRejectedValue(new Error('no worker'));
      guide.follow('');
      await vi.waitFor(() => expect(guide.failed()).toBe(true));
      guide.retry();
      expect(guide.failed()).toBe(false);
      await vi.waitFor(() => expect(guide.failed()).toBe(true));
    });

    it('clears the failure on a new follow, and when the cube reaches its target', async () => {
      solver.mockRejectedValueOnce(new Error('no worker'));
      guide.follow('');
      await vi.waitFor(() => expect(guide.failed()).toBe(true));
      cube.status.set('idle');
      guide.follow('');
      expect(guide.failed()).toBe(false);

      cube.status.set('connected');
      solver.mockRejectedValueOnce(new Error('no worker'));
      guide.follow('');
      await vi.waitFor(() => expect(guide.failed()).toBe(true));
      play("F'");
      expect(guide.failed()).toBe(false);
      expect(guide.path()).toEqual([]);
    });

    it('does nothing on retry with nothing followed', () => {
      guide.retry();

      expect(solver).not.toHaveBeenCalled();
    });
  });

  describe('timeout', () => {
    let ways: ((path: string[]) => void)[];

    beforeEach(() => {
      vi.useFakeTimers();
      ways = [];
      solver.mockImplementation(() => new Promise((resolve) => ways.push(resolve)));
      cube.facelets.set(turn(SOLVED_FACELETS, 'F'));
    });

    afterEach(() => vi.useRealTimers());

    it('fails after 15 seconds without a way, and still shows a late one', async () => {
      guide.follow('');
      vi.advanceTimersByTime(14_999);
      expect(guide.failed()).toBe(false);
      vi.advanceTimersByTime(1);
      expect(guide.failed()).toBe(true);

      ways[0](['B']);
      await vi.waitFor(() => expect(guide.path()).toEqual(['B']));
      expect(guide.failed()).toBe(false);
    });

    it('drops the timeout once the way comes', async () => {
      guide.follow('');
      ways[0](['B']);
      await vi.waitFor(() => expect(guide.path()).toEqual(['B']));
      vi.advanceTimersByTime(20_000);
      expect(guide.failed()).toBe(false);
    });

    it('starts the timeout again on a new request, and ignores the late way of the old one', async () => {
      guide.follow('');
      vi.advanceTimersByTime(10_000);
      play('U');
      vi.advanceTimersByTime(10_000);
      expect(guide.failed()).toBe(false);
      vi.advanceTimersByTime(5_000);
      expect(guide.failed()).toBe(true);

      ways[0](['B']);
      await Promise.resolve();
      expect([guide.path(), guide.failed()]).toEqual([null, true]);
    });

    it('drops the way of an older state on a retry after the timeout', () => {
      cube.facelets.set(SOLVED_FACELETS);
      guide.follow("R U2 F'");
      cube.facelets.set(turn(SOLVED_FACELETS, 'L'));
      guide.follow("R U2 F'");
      vi.advanceTimersByTime(15_000);
      expect(guide.failed()).toBe(true);

      guide.retry();
      expect([guide.path(), guide.failed()]).toEqual([null, false]);
      expect(solver).toHaveBeenLastCalledWith(turn(SOLVED_FACELETS, 'L'), "R U2 F' F U2 R'");
    });

    it('drops the timeout when the follow stops', () => {
      guide.follow('');
      cube.status.set('idle');
      guide.follow('');
      vi.advanceTimersByTime(20_000);
      expect(guide.failed()).toBe(false);
    });
  });
});
