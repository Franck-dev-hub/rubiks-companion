import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { TimerPage } from './timer-page';
import { TimerPageHarness, key } from './timer-page.harness';
import { CUBE_SOLVER, CubeSolver } from '../../shared/cube/cube-pattern';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { Solve } from '../../shared/solves/solve';
import { SolvesService } from '../../shared/solves/solves.service';
import { TimerClock } from './timer-clock.service';

describe('CubeStart recording', () => {
  const page = new TimerPageHarness();
  const SCRAMBLE = "R U R' U'";
  // The solve: back to the scramble's start, the first move (D) undone on the way.
  const SOLUTION = ["D'", 'U', 'R', "U'", "R'"];
  let fixture: ComponentFixture<TimerPage>;
  let clock: ReturnType<typeof vi.spyOn>;
  let cube: SmartCubeService;
  let solves: SolvesService;

  const phase = (): string => page.service(TimerClock).phase();
  const timed = (from: number, moves: readonly string[]) =>
    moves.map((move, index) => ({ move, atMs: from + index * 1_000 }));

  async function play(move: string, hostMs: number, cubeMs: number | null = null): Promise<void> {
    clock.mockReturnValue(hostMs);
    cube.facelets.update((facelets) => turn(facelets, move));
    cube.moves.next({ move, hostMs, cubeMs });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function scramble(from: number): Promise<void> {
    for (const [index, move] of SCRAMBLE.split(' ').entries()) {
      await play(move, from + index * 100);
    }
  }

  async function solveFrom(from: number): Promise<void> {
    for (const [index, move] of SOLUTION.entries()) {
      await play(move, from + index * 1_000);
    }
  }

  async function connect(): Promise<void> {
    await page.create();
    ({ fixture } = page);
    cube = TestBed.inject(SmartCubeService);
    solves = TestBed.inject(SolvesService);
    cube.facelets.set(SOLVED_FACELETS);
    cube.status.set('connected');
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function recorded(): Promise<Solve> {
    await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));

    return solves.solves()[0];
  }

  beforeAll(stubDialog);
  beforeEach(() => {
    localStorage.clear();
    TestBed.overrideProvider(CUBE_SOLVER, { useValue: vi.fn<CubeSolver>(async () => ['F']) });
    clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  });
  afterEach(() => vi.restoreAllMocks());

  describe('with the automatic timer on', () => {
    beforeEach(() => localStorage.setItem('rubiks-companion.cube-timer', 'on'));

    it('keeps the moves from the starting one to the solving one, on the device clock (CA1 to CA4, CA6)', async () => {
      await connect();
      await scramble(1_000);
      await play('D', 5_000);
      await solveFrom(6_000);

      expect(await recorded()).toMatchObject({
        source: 'smart-cube',
        timeMs: 5_000,
        moves: timed(0, ['D', ...SOLUTION]),
      });
      await page.expectText('.timer-pad__time', '5.00');
      await play('F', 20_000);
      expect(solves.solves()[0].moves).toHaveLength(6);
    });

    it('leaves out the move that starts the inspection (CA3)', async () => {
      localStorage.setItem('rubiks-companion.inspection', 'on');
      await connect();
      await scramble(1_000);
      expect(phase()).toBe('inspecting');
      await play('D', 5_000);
      await solveFrom(6_000);

      expect((await recorded()).moves?.[0]).toEqual({ move: 'D', atMs: 0 });
    });

    it('times the solve on the fitted cube clock, not between receptions (CA4, CA5)', async () => {
      // No covariance with the moves: the fit removes this delay exactly.
      const delays = [70, 0, 0, 0, 0, 0, 0, 0, 154, 0, 0, 0];
      const moves = ['D', 'F', "F'", 'F', "F'", 'B', "B'", ...SOLUTION];
      await connect();
      await scramble(1_000);
      for (const [index, move] of moves.entries()) {
        await play(move, 5_000 + index * 1_000 + delays[index], 100_000 + index * 1_000);
      }

      const solve = await recorded();
      expect(solve).toMatchObject({ source: 'smart-cube', timeMs: 11_000 });
      expect(solve.moves?.at(-1)).toEqual({ move: "R'", atMs: 11_000 });
      await page.expectText('.timer-pad__time', '11.00');
    });

    it('keeps the device clock with a cube clock but under 10 moves (CA6)', async () => {
      await connect();
      await scramble(1_000);
      await play('D', 5_080, 100_000);
      for (const [index, move] of SOLUTION.entries()) {
        await play(move, 6_000 + index * 1_000, 101_000 + index * 1_000);
      }

      expect((await recorded()).timeMs).toBe(4_920);
    });

    it('records a manual solve started by hand and stopped by the cube (CA7)', async () => {
      await connect();
      await scramble(1_000);
      key('keydown', 2_000);
      key('keyup', 2_500);
      await play('D', 3_000);
      await solveFrom(4_000);

      expect(await recorded()).toMatchObject({
        source: 'manual',
        timeMs: 5_500,
        moves: timed(500, ['D', ...SOLUTION]),
      });
    });

    it('records a manual solve started by the cube and stopped by a key (CA8)', async () => {
      await connect();
      await scramble(1_000);
      await play('D', 5_000);
      await play("D'", 6_000);
      key('keydown', 8_000, 'KeyA');
      key('keyup', 8_100, 'KeyA');

      expect(await recorded()).toMatchObject({
        source: 'manual',
        timeMs: 3_000,
        moves: timed(0, ['D', "D'"]),
      });
    });
  });

  it('records no move without a connected cube (CA10)', async () => {
    await page.create();
    solves = TestBed.inject(SolvesService);
    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 3_000, 'KeyA');
    key('keyup', 3_100, 'KeyA');

    expect(await recorded()).toMatchObject({ source: 'manual', timeMs: 1_500, moves: null });
  });

  describe('with the automatic timer off', () => {
    it.each(['on', 'off'])(
      'neither inspects nor starts on the move after the scramble, inspection %s (CA13)',
      async (inspection) => {
        localStorage.setItem('rubiks-companion.inspection', inspection);
        await connect();
        await scramble(1_000);
        expect(phase()).toBe('idle');

        await play('D', 5_000);
        expect(phase()).toBe('idle');
      },
    );

    it('keeps the moves between a start and a stop by hand, the solved cube stopping nothing (CA13, CA14)', async () => {
      await connect();
      await scramble(1_000);
      key('keydown', 2_000);
      key('keyup', 2_500);
      await play('D', 3_000);
      await solveFrom(4_000);
      expect(phase()).toBe('running');

      key('keydown', 9_000, 'KeyA');
      key('keyup', 9_100, 'KeyA');
      expect(await recorded()).toMatchObject({
        source: 'manual',
        timeMs: 6_500,
        moves: timed(500, ['D', ...SOLUTION]),
      });
    });
  });
});
