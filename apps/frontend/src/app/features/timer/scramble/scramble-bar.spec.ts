import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { TimerPage } from '../timer-page';
import { TimerPageHarness, key } from '../timer-page.harness';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { CUBE_SOLVER, CubeSolver } from '../../../shared/cube/cube-pattern';
import { SOLVED_FACELETS, turn } from '../../../shared/cube/facelets';
import { SmartCubeService } from '../../../shared/cube/smart-cube.service';

describe('ScrambleBar', () => {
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
  beforeEach(() => localStorage.clear());

  describe('with a scramble', () => {
    beforeEach(() => createPage());

    it('shows the scramble', () => {
      expect(element.querySelector('.scramble-bar__scramble')?.textContent).toContain("R U R' U'");
    });

    it('draws the scramble, large on a tap, and leaves the keys alone meanwhile', async () => {
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(element.querySelector('.scramble-bar__preview svg')).not.toBeNull();
      }, 10_000);
      expect(element.querySelector('.scramble-bar__preview [data-copy-id]')).toBeNull();

      (element.querySelector('.scramble-bar__preview') as HTMLButtonElement).click();
      fixture.detectChanges();
      await vi.waitFor(
        () => expect(element.querySelector('.preview-sheet svg')).not.toBeNull(),
        10_000,
      );
      key('keydown', 1_000);
      key('keyup', 1_500);
      fixture.detectChanges();

      expect(element.querySelector('.timer-pad__time')?.textContent).toBe('0.00');
    });
  });

  it('draws a new scramble on request', async () => {
    let calls = 0;
    await createPage(async () => (++calls === 1 ? 'F R U' : 'B L D'));

    (element.querySelector('[aria-label="New scramble"]') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.scramble-bar__scramble')?.textContent).toContain('B L D');
    });
  });

  it('keeps the scramble of the event picked last, whichever comes first', async () => {
    let releaseFirst: (scramble: string) => void = () => undefined;
    const first = new Promise<string>((resolve) => (releaseFirst = resolve));
    await createPage((event) => (event === '333oh' ? Promise.resolve('R U') : first), false);
    const cubes = TestBed.inject(CubesService);
    const session = await cubes.addSession(cubes.cube()?.id as string, '333oh', null, 'green');

    cubes.select(session.id);
    await expectText('.scramble-bar__scramble', 'R U');
    releaseFirst("F' B'");
    await new Promise((resolve) => setTimeout(resolve));

    await expectText('.scramble-bar__scramble', 'R U');
  });

  it('offers a retry when no scramble can be generated', async () => {
    let calls = 0;
    await createPage(async () => {
      calls++;
      if (calls <= 3) {
        throw new Error('worker failed');
      }

      return 'F R U';
    });

    await expectText('.scramble-bar__scramble button', 'Retry');
    (element.querySelector('.scramble-bar__scramble button') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.scramble-bar__scramble')?.textContent).toContain('F R U');
    });
  });

  describe('with a connected cube', () => {
    const solver = vi.fn<CubeSolver>();
    const connect = async (): Promise<void> => {
      TestBed.overrideProvider(CUBE_SOLVER, { useValue: solver });
      await createPage();
      const cube = TestBed.inject(SmartCubeService);
      cube.facelets.set(turn(SOLVED_FACELETS, 'U'));
      cube.status.set('connected');
    };
    const scrambleText = (): string =>
      element.querySelector('.scramble-bar__scramble')?.textContent ?? '';

    it('tells a failed guide, hides the scramble, keeps its drawing and retries', async () => {
      solver.mockRejectedValueOnce(new Error('no way')).mockResolvedValue(['F', 'R']);
      await connect();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(scrambleText()).toContain('Working out the moves failed');
      });
      expect(scrambleText()).not.toContain("R U R' U'");
      expect(element.querySelector('app-scramble-preview')).not.toBeNull();

      const retry = element.querySelector('.scramble-bar__scramble button') as HTMLButtonElement;
      expect(retry.textContent?.trim()).toBe('Retry');
      retry.click();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(scrambleText()).toContain('F R');
      });
      expect(scrambleText()).not.toContain('failed');
    });

    it('shows the scrambled cube over a failure', async () => {
      solver.mockRejectedValue(new Error('no way'));
      await connect();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(scrambleText()).toContain('failed');
      });

      const cube = TestBed.inject(SmartCubeService);
      cube.facelets.set([..."R U R' U'".split(' ')].reduce(turn, SOLVED_FACELETS));
      cube.moves.next({ move: "U'", hostMs: 1, cubeMs: null });

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(scrambleText()).toContain('Scrambled');
      });
    });
  });

  describe('scramble modes', () => {
    it('refuses to start while the typed scramble is not valid notation', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'typed');
      await createPage(undefined, false);
      fixture.detectChanges();
      const field = element.querySelector('textarea') as HTMLTextAreaElement;
      field.value = "R U'; DROP TABLE solves";
      field.dispatchEvent(new Event('input'));

      await expectText(
        '.scramble-bar__typed-error',
        'These moves do not fit this puzzle: fix them or clear the field to start.',
      );
      key('keydown', 1_000);
      fixture.detectChanges();

      expect(field.getAttribute('aria-invalid')).toBe('true');
      expect(element.querySelector('.timer-page--focused')).toBeNull();
    });

    it('builds the scramble from the move pad', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'typed');
      await createPage(undefined, false);
      fixture.detectChanges();
      const tap = (label: string): void => {
        const buttons = [
          ...element.querySelectorAll<HTMLButtonElement>(
            '.scramble-bar__move, .scramble-bar__move-tool',
          ),
        ];
        buttons.find((button) => button.textContent?.trim() === label)?.click();
        fixture.detectChanges();
      };

      tap('R');
      tap("U'");
      tap('F2');
      tap('Remove the last move');

      const field = element.querySelector('textarea') as HTMLTextAreaElement;
      expect(field.value).toBe("R U'");
      expect(element.querySelectorAll('.scramble-bar__move')).toHaveLength(18);
    });
  });
});
