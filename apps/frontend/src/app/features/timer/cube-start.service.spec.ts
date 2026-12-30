import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { TimerPage } from './timer-page';
import { TimerPageHarness, key } from './timer-page.harness';
import { CUBE_SOLVER, CubeSolver } from '../../shared/cube/cube-pattern';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { ScrambleService } from './scramble.service';
import { TimerClock } from './timer-clock.service';

describe('CubeStart', () => {
  const page = new TimerPageHarness();
  let fixture: ComponentFixture<TimerPage>;
  let element: HTMLElement;
  const createPage = async (...args: Parameters<TimerPageHarness['create']>): Promise<void> => {
    await page.create(...args);
    ({ fixture, element } = page);
  };
  const expectText = (selector: string, text: string): Promise<void> =>
    page.expectText(selector, text);

  beforeAll(stubDialog);
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('rubiks-companion.cube-timer', 'on');
  });

  describe('with a scramble', () => {
    beforeEach(() => createPage());

    it('stops on the move that solves the connected cube', async () => {
      const solves = TestBed.inject(SolvesService);
      const cube = TestBed.inject(SmartCubeService);
      await expectText('.scramble-bar__scramble', "R U R' U'");
      key('keydown', 1_000);
      key('keyup', 1_500);

      cube.facelets.set(turn(SOLVED_FACELETS, 'R'));
      cube.moves.next({ move: 'U', hostMs: 4_000, cubeMs: null });
      expect(solves.solves()).toHaveLength(0);

      cube.facelets.set(SOLVED_FACELETS);
      cube.moves.next({ move: "R'", hostMs: 9_250, cubeMs: null });
      await vi.waitFor(() => expect(solves.solves()[0]?.timeMs).toBe(7_750));

      // The next press starts a new solve, with no stopping key left to release.
      key('keydown', 20_000);
      expect(page.service(TimerClock).phase()).toBe('holding');
    });
  });

  describe('started by the smart cube', () => {
    const SCRAMBLE = "R U R' U'";
    // The solve: back to the scramble's start, the first move (D) undone on the way.
    const SOLUTION = ["D'", 'U', 'R', "U'", "R'"];
    let solver: ReturnType<typeof vi.fn<CubeSolver>>;
    let clock: ReturnType<typeof vi.spyOn>;
    let cube: SmartCubeService;
    let solves: SolvesService;

    const phase = (): string => page.service(TimerClock).phase();

    // The move reaches the page at its own time, on the same clock as the keys.
    async function play(move: string, hostMs: number): Promise<void> {
      clock.mockReturnValue(hostMs);
      cube.facelets.update((facelets) => turn(facelets, move));
      cube.moves.next({ move, hostMs, cubeMs: null });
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

    async function connect(facelets = SOLVED_FACELETS, waitForScramble = true): Promise<void> {
      await createPage(undefined, waitForScramble);
      cube = TestBed.inject(SmartCubeService);
      solves = TestBed.inject(SolvesService);
      cube.facelets.set(facelets);
      cube.status.set('connected');
      await fixture.whenStable();
      fixture.detectChanges();
    }

    beforeEach(() => {
      solver = vi.fn<CubeSolver>(async () => ['F']);
      TestBed.overrideProvider(CUBE_SOLVER, { useValue: solver });
      clock = vi.spyOn(performance, 'now').mockReturnValue(0);
    });
    afterEach(() => vi.restoreAllMocks());

    it('starts on the move after the scramble, and stops on the solved cube (CA1, CA6, CA12)', async () => {
      await connect();
      await scramble(1_000);
      expect(phase()).toBe('idle');
      await expectText('.scramble-bar__scramble', 'Scrambled');

      await play('D', 5_000);
      expect(phase()).toBe('running');
      expect(element.querySelector('.scramble-bar__scramble')?.textContent?.trim()).toBe(SCRAMBLE);

      await solveFrom(6_000);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
      expect(solves.solves()[0]).toMatchObject({
        timeMs: 5_000,
        penalty: 'none',
        scramble: { moves: SCRAMBLE, source: 'generated' },
        source: 'smart-cube',
      });
      expect(solver).not.toHaveBeenCalled();
    });

    it('never starts on a move of the scramble, a wrong one or its correction (CA2)', async () => {
      await connect();
      for (const [index, move] of ['R', 'U', 'F', "F'", "R'", "U'"].entries()) {
        await play(move, 1_000 + index * 100);
        expect(phase()).toBe('idle');
      }
      expect(solver).toHaveBeenCalled();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(element.querySelector('.scramble-bar__scramble')?.textContent).toContain(
          'Scrambled',
        );
      });
    });

    describe('with the inspection on', () => {
      beforeEach(() => localStorage.setItem('rubiks-companion.inspection', 'on'));

      it.each([
        [14_999, 'none'],
        [15_000, '+2'],
        [17_000, 'DNF'],
      ])(
        'inspects from the scramble, then starts %i ms later with %s (CA3, CA4)',
        async (inspectionMs, penalty) => {
          await connect();
          await scramble(1_000);
          expect(phase()).toBe('inspecting');
          expect(element.querySelector('.timer-pad__countdown')).not.toBeNull();

          await play('D', 1_300 + inspectionMs);
          expect(phase()).toBe('running');
          await solveFrom(1_300 + inspectionMs + 1_000);
          await vi.waitFor(() => expect(solves.solves()[0]?.penalty).toBe(penalty));
        },
      );

      it('records a DNF and shows a new scramble when no move comes in 17 seconds (CA5)', async () => {
        await connect();
        const scrambles = TestBed.inject(ScrambleService);
        const next = vi.spyOn(scrambles, 'next').mockResolvedValue('F2 D');
        await scramble(1_000);

        clock.mockReturnValue(1_300 + 16_999);
        await new Promise(requestAnimationFrame);
        expect(phase()).toBe('inspecting');
        clock.mockReturnValue(1_300 + 17_000);

        await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
        expect(solves.solves()[0]).toMatchObject({
          timeMs: 0,
          penalty: 'DNF',
          scramble: { moves: SCRAMBLE },
          source: 'smart-cube',
          moves: [],
        });
        expect(phase()).toBe('idle');
        expect(next).toHaveBeenCalled();
        await expectText('.scramble-bar__scramble', 'F');
      });

      it('starts nothing from a cube already scrambled at connection (CA13)', async () => {
        await connect(SCRAMBLE.split(' ').reduce(turn, SOLVED_FACELETS));
        await play('D', 1_000);
        expect(phase()).toBe('idle');

        await play("D'", 2_000);
        expect(phase()).toBe('inspecting');
      });
    });

    it('starts on the move after a cube already scrambled at connection (CA13)', async () => {
      await connect(SCRAMBLE.split(' ').reduce(turn, SOLVED_FACELETS));
      await expectText('.scramble-bar__scramble', 'Scrambled');

      await play('D', 1_000);
      expect(phase()).toBe('running');
    });

    it('starts the next solve from the next scramble, without the keys (CA7)', async () => {
      await connect();
      await scramble(1_000);
      await play('D', 2_000);
      await solveFrom(3_000);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
      await expectText('.scramble-bar__scramble', SCRAMBLE);

      await scramble(20_000);
      await play('D', 21_000);
      expect(phase()).toBe('running');
      await solveFrom(22_000);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(2));
      expect(solves.solves()[0].timeMs).toBe(5_000);
    });

    it('still starts on the space bar, and the first move does not restart it (CA8)', async () => {
      await connect();
      await scramble(1_000);
      key('keydown', 2_000);
      key('keyup', 2_500);
      expect(phase()).toBe('running');

      await play('D', 3_000);
      key('keydown', 6_000, 'KeyA');
      key('keyup', 6_100, 'KeyA');
      await vi.waitFor(() => expect(solves.solves()[0]?.timeMs).toBe(3_500));
    });

    it('starts nothing behind an open panel (CA9)', async () => {
      await connect();
      await scramble(1_000);
      (element.querySelector('[aria-label="Timer options"]') as HTMLButtonElement).click();
      fixture.detectChanges();

      solver.mockReturnValue(new Promise(() => undefined));
      await play('D', 2_000);
      expect(phase()).toBe('idle');
      // Even with the way back still being worked out (CA11).
      expect(element.querySelector('.scramble-bar__scramble')?.textContent?.trim()).toBe(SCRAMBLE);
    });

    it('starts nothing blindfolded (CA9)', async () => {
      await connect();
      const cubes = TestBed.inject(CubesService);
      const blind = await cubes.addSession(cubes.cube()?.id ?? '', '333bf', null, 'red');
      cubes.select(blind.id);
      await fixture.whenStable();
      await expectText('.scramble-bar__scramble', SCRAMBLE);

      await scramble(1_000);
      await play('D', 2_000);
      expect(phase()).toBe('idle');
    });

    it.each(['typed', 'none'])('starts nothing in the "%s" scramble mode (CA9)', async (mode) => {
      localStorage.setItem('rubiks-companion.scrambles', mode);
      await connect(SOLVED_FACELETS, false);
      await scramble(1_000);
      await play('D', 2_000);

      expect(phase()).toBe('idle');
    });

    it('starts nothing without a connected cube (CA10)', async () => {
      await createPage();
      cube = TestBed.inject(SmartCubeService);
      await scramble(1_000);
      await play('D', 2_000);

      expect(phase()).toBe('idle');
    });
  });
});
