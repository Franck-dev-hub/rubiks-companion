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

  it('only adds the way back in front after wrong moves, and never changes the rest', () => {
    guide.follow("R U2 F'");
    const steps = (['L', "D'", 'D', 'U', 'L2', "L'", 'R'] as const).map((move) => {
      play(move);

      return guide.path()?.join(' ');
    });

    expect(steps).toEqual([
      "L' R U2 F'",
      "D L' R U2 F'",
      "L' R U2 F'",
      "U' L' R U2 F'",
      "L2 U' L' R U2 F'",
      "L' U' L' R U2 F'",
      "R' L' U' L' R U2 F'",
    ]);
    expect(solver).not.toHaveBeenCalled();
  });

  it('always leads to the scramble, whatever the moves', () => {
    const scramble = "D2 F' L U2 B R' D L2 F2 U' R2 B'";
    const target = scramble.split(' ').reduce(turn, SOLVED_FACELETS);
    guide.follow(scramble);

    for (const move of "D L' D F2 F R L' L U2 B' U D' R2 F'".split(' ')) {
      play(move);
      expect(guide.path()?.reduce(turn, cube.facelets()), move).toBe(target);
    }
    expect(solver).not.toHaveBeenCalled();
  });

  it('takes two moves of opposite faces in either order', () => {
    guide.follow("R L2 F'");
    play('L');
    expect(guide.path()).toEqual(['R', 'L', "F'"]);
    play('L');
    expect(guide.path()).toEqual(['R', "F'"]);
  });

  it('works out a new way once too far from the path', async () => {
    guide.follow("R U2 F'");
    for (let count = 0; count < 5; count += 1) {
      play('L');
      play('U');
    }
    expect(guide.path()).toHaveLength(13);
    play('L');

    await vi.waitFor(() => expect(guide.path()).toEqual(['D2', 'B']));
  });

  it('keeps its way when the cube repeats its state after each move', async () => {
    cube.facelets.set(turn(turn(SOLVED_FACELETS, 'B'), 'F2'));
    solver.mockResolvedValueOnce(['R2', "D'", 'L']);
    guide.follow("R U2 F'");
    guide.follow("R U2 F'");
    await vi.waitFor(() => expect(guide.path()).toEqual(['R2', "D'", 'L']));

    for (const [move, left] of [
      ['R', ['R', "D'", 'L']],
      ['R', ["D'", 'L']],
    ] as const) {
      play(move);
      guide.follow("R U2 F'");
      expect(guide.path()).toEqual(left);
    }
    expect(solver).toHaveBeenCalledOnce();
  });

  it('goes back to the path after moves the cube did not tell', async () => {
    guide.follow("R U2 F'");
    play('R');
    solver.mockResolvedValueOnce(['D', "L'"]);
    cube.facelets.update((facelets) => turn(turn(facelets, 'L'), "D'"));
    guide.follow("R U2 F'");

    await vi.waitFor(() => expect(guide.path()).toEqual(['D', "L'", 'U2', "F'"]));
    expect(solver).toHaveBeenCalledWith(expect.any(String), "R U2 F' F U2");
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
      expect(guide.path()).toEqual(["L'", 'U2', "F'"]);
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

    it('is no longer scrambled once a move leaves the scramble', () => {
      solver.mockReturnValue(new Promise(() => undefined));
      guide.follow('R');
      play('R');
      play('D');

      expect(guide.scrambled()).toBe(false);
      expect(guide.path()).toEqual(["D'"]);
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
