import { TestBed } from '@angular/core/testing';
import { CUBE_SOLVER, CubeSolver } from './cube-pattern';
import { SOLVED_FACELETS, turn } from './facelets';
import { ScrambleGuide } from './scramble-guide';
import { SmartCubeService } from './smart-cube.service';

describe('ScrambleGuide', () => {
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

  it('follows the scramble from a solved cube, move by move', () => {
    guide.follow("R U2 F'");
    play('R');
    play('U');

    expect(guide.path()).toEqual(['U', "F'"]);
    play('U');
    play("F'");
    expect(guide.path()).toEqual([]);
    expect(solver).not.toHaveBeenCalled();
  });

  it('works the way out again after a wrong move', async () => {
    guide.follow("R U2 F'");
    play('L');

    await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
    expect(solver).toHaveBeenCalledWith(turn(SOLVED_FACELETS, 'L'), "R U2 F'");
  });

  it('works the way out from a cube that is not solved', async () => {
    cube.facelets.set(turn(SOLVED_FACELETS, 'F'));
    guide.follow("R U2 F'");

    await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
  });

  it('follows nothing without a connected cube', () => {
    cube.status.set('idle');
    guide.follow("R U2 F'");

    expect(guide.path()).toBeNull();
  });

  describe('scramble reached', () => {
    let reached: number[];
    let left: number[];

    beforeEach(() => {
      reached = [];
      left = [];
      guide.reached.subscribe((at) => reached.push(at));
      guide.left.subscribe((at) => left.push(at));
    });

    it('tells the move that reaches the scramble, then the next one', () => {
      guide.follow("R U2 F'");
      play('R', 1);
      play('U', 2);
      play('U', 3);
      expect(guide.scrambled()).toBe(false);

      play("F'", 4);
      expect(guide.scrambled()).toBe(true);
      expect([reached, left]).toEqual([[4], []]);

      play('D', 5);
      expect(guide.scrambled()).toBe(false);
      expect([reached, left]).toEqual([[4], [5]]);
    });

    it('waits for a wrong move and its correction to reach the scramble', async () => {
      guide.follow("R U2 F'");
      play('R', 1);
      play('L', 2);
      await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
      play("L'", 3);
      play('U2', 4);
      expect([reached, left]).toEqual([[], []]);

      play("F'", 5);
      expect([reached, left]).toEqual([[5], []]);
    });

    it('knows the cube is scrambled from the start, without telling a move', () => {
      cube.facelets.set(['R', 'U2', "F'"].reduce(turn, SOLVED_FACELETS));
      guide.follow("R U2 F'");

      expect(guide.scrambled()).toBe(true);
      expect(guide.path()).toEqual([]);
      expect(reached).toEqual([]);

      play('D', 1);
      expect(left).toEqual([1]);
    });

    it('is no longer scrambled while the way back is worked out', () => {
      solver.mockReturnValue(new Promise(() => undefined));
      guide.follow('R');
      play('R');
      play('D');

      expect(guide.scrambled()).toBe(false);
      expect(guide.path()).toEqual([]);
    });

    it('drops the way worked out for a state the cube has left', async () => {
      const ways: ((path: string[]) => void)[] = [];
      solver.mockImplementation(() => new Promise((resolve) => ways.push(resolve)));
      cube.facelets.set(turn(SOLVED_FACELETS, 'F'));
      guide.follow("R U2 F'");
      play('B');

      expect(solver).toHaveBeenCalledTimes(2);
      expect(solver).toHaveBeenLastCalledWith(turn(turn(SOLVED_FACELETS, 'F'), 'B'), "R U2 F'");
      ways[0](['L']);
      await Promise.resolve();
      expect(guide.path()).toBeNull();
      ways[1](['D2']);
      await vi.waitFor(() => expect(guide.path()).toEqual(['D2']));
    });

    it('has no state to reach with wide moves, and keeps to the path', async () => {
      solver.mockResolvedValue([]);
      cube.facelets.set(turn(SOLVED_FACELETS, 'F'));
      guide.follow('R Uw');

      await vi.waitFor(() => expect(guide.scrambled()).toBe(true));
      play('D', 1);
      expect([reached, left]).toEqual([[], []]);
    });
  });
});
