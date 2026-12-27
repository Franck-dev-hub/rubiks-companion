/* eslint-disable max-lines */
import { CUBE_SOLVER, CubeSolver } from '../../shared/cube/cube-pattern';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import 'fake-indexeddb/auto';
import { FocusModeService } from '../../core/focus-mode.service';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, map } from 'rxjs';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { SCRAMBLE_GENERATOR, ScrambleService } from './scramble.service';
import { TimerPage } from './timer-page';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';

function key(type: 'keydown' | 'keyup', timeStamp: number, code = 'Space'): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    code,
    key: code === 'Space' ? ' ' : code,
    cancelable: true,
  });
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  document.dispatchEvent(event);

  return event;
}

function generatorReturning(scramble: Promise<string>) {
  return async () => scramble;
}

describe('TimerPage', () => {
  // IndexedDB answers outside Angular's view: poll until the page shows the expected text.
  async function expectText(selector: string, text: string): Promise<void> {
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector(selector)?.textContent?.trim()).toBe(text);
    });
  }

  let fixture: ComponentFixture<TimerPage>;
  let element: HTMLElement;
  // A phone unless a test says otherwise: jsdom's window is desktop wide.
  const wide = new BehaviorSubject(false);

  async function createPage(
    generator: (event: string) => Promise<string> = async () => "R U R' U'",
    waitForScramble = true,
  ): Promise<void> {
    wide.next(false);
    TestBed.configureTestingModule({
      imports: [TimerPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`timer-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
        { provide: SCRAMBLE_GENERATOR, useValue: generator },
        {
          provide: BreakpointObserver,
          useValue: {
            observe: () =>
              wide.pipe(map((matches): BreakpointState => ({ matches, breakpoints: {} }))),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(TimerPage);
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    const cubes = TestBed.inject(CubesService);
    await vi.waitFor(() => expect(cubes.session()).not.toBeNull());
    // The scramble comes once the session is read from IndexedDB, or fails.
    await vi.waitFor(() => {
      if (!waitForScramble) {
        return;
      }
      fixture.detectChanges();
      expect(element.querySelector('.timer-page__scramble')?.textContent).not.toContain(
        'Generating',
      );
    });
  }

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  describe('with a scramble', () => {
    beforeEach(() => createPage());

    it('shows the scramble', () => {
      expect(element.querySelector('.timer-page__scramble')?.textContent).toContain("R U R' U'");
    });

    it('times a solve with the space bar and lists it', async () => {
      key('keydown', 1_000);
      key('keyup', 1_500);
      key('keydown', 13_840, 'KeyA');
      key('keyup', 13_900);

      await expectText('.timer-page__solve-time', '12.34');
      expect(element.querySelector('.timer-page__time')?.textContent).toBe('12.34');
      expect(element.querySelector('.timer-page__number')?.textContent).toBe('1');
    });

    it('draws the scramble, large on a tap, and leaves the keys alone meanwhile', async () => {
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(element.querySelector('.timer-page__preview svg')).not.toBeNull();
      }, 10_000);
      expect(element.querySelector('.timer-page__preview [data-copy-id]')).toBeNull();

      (element.querySelector('.timer-page__preview') as HTMLButtonElement).click();
      fixture.detectChanges();
      await vi.waitFor(
        () => expect(element.querySelector('.timer-page__preview-dialog svg')).not.toBeNull(),
        10_000,
      );
      key('keydown', 1_000);
      key('keyup', 1_500);
      fixture.detectChanges();

      expect(element.querySelector('.timer-page__time')?.textContent).toBe('0.00');
    });

    it('colours the time while the space bar is held', () => {
      key('keydown', 1_000);
      fixture.detectChanges();

      expect(
        element.querySelector('.timer-page__time--holding, .timer-page__time--armed'),
      ).not.toBeNull();
    });

    it('prevents the page from scrolling on the space bar', () => {
      expect(key('keydown', 1_000).defaultPrevented).toBe(true);
    });

    it('marks the last solve +2', async () => {
      key('keydown', 1_000);
      key('keyup', 1_500);
      key('keydown', 11_500);
      key('keyup', 11_600);
      await expectText('.timer-page__solve-time', '10.00');

      (element.querySelector('.timer-page__penalty') as HTMLButtonElement).click();

      await expectText('.timer-page__solve-time', '12.00+');
      expect(element.querySelector('.timer-page__stat--best dd')?.textContent?.trim()).toBe(
        '12.00',
      );
      expect(element.querySelector('.timer-page__time')?.textContent).toBe('12.00+');
    });
    it('does not arm a hold cut by the window losing focus', async () => {
      key('keydown', 1_000);
      window.dispatchEvent(new Event('blur'));
      key('keyup', 1_500);
      key('keydown', 5_000, 'KeyA');
      fixture.detectChanges();

      expect(element.querySelector('.timer-page__time')?.textContent).toBe('0.00');
      expect(element.querySelector('.timer-page__solve-time')).toBeNull();
    });

    it('does not arm a hold cut by a pointer cancel', () => {
      const pad = element.querySelector('.timer-page__pad') as HTMLElement;
      key('keydown', 1_000);
      pad.dispatchEvent(new Event('pointercancel'));
      key('keyup', 1_500);
      fixture.detectChanges();

      expect(element.querySelector('.timer-page__pad--armed')).toBeNull();
      expect(element.querySelector('.timer-page__time')?.textContent).toBe('0.00');
    });
  });

  it('records each solve with the scramble shown when it started', async () => {
    let count = 0;
    await createPage(async () => `scramble ${++count}`);

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 3_000, 'KeyA');
    key('keyup', 3_100);
    await expectText('.timer-page__scramble', 'scramble 2');

    key('keydown', 4_000);
    key('keyup', 4_500);
    key('keydown', 6_000, 'KeyA');
    key('keyup', 6_100);

    const solves = TestBed.inject(SolvesService);
    await vi.waitFor(() =>
      expect(solves.solves().map((solve) => solve.scramble?.moves)).toEqual([
        'scramble 2',
        'scramble 1',
      ]),
    );
  });

  it('starts a new hold after a stop with another key', async () => {
    await createPage();

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 3_000, 'KeyA');
    key('keyup', 3_100, 'KeyA');
    await expectText('.timer-page__solve-time', '1.50');

    key('keydown', 4_000);
    fixture.detectChanges();

    expect(
      element.querySelector('.timer-page__pad--holding, .timer-page__pad--armed'),
    ).not.toBeNull();
  });

  it('ignores a hold while the scramble is not ready', async () => {
    await createPage(generatorReturning(new Promise(() => undefined)), false);

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 5_000, 'KeyA');
    fixture.detectChanges();

    expect(element.querySelector('.timer-page__time')?.textContent).toBe('0.00');
  });

  it('draws a new scramble on request', async () => {
    let calls = 0;
    await createPage(async () => (++calls === 1 ? 'F R U' : 'B L D'));

    (element.querySelector('[aria-label="New scramble"]') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.timer-page__scramble')?.textContent).toContain('B L D');
    });
  });

  it('keeps the scramble of the event picked last, whichever comes first', async () => {
    let releaseFirst: (scramble: string) => void = () => undefined;
    const first = new Promise<string>((resolve) => (releaseFirst = resolve));
    await createPage((event) => (event === '333oh' ? Promise.resolve('R U') : first), false);
    const cubes = TestBed.inject(CubesService);
    const session = await cubes.addSession(cubes.cube()?.id as string, '333oh', null, 'green');

    cubes.select(session.id);
    await expectText('.timer-page__scramble', 'R U');
    releaseFirst("F' B'");
    await new Promise((resolve) => setTimeout(resolve));

    await expectText('.timer-page__scramble', 'R U');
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

    await expectText('.timer-page__scramble button', 'Retry');
    (element.querySelector('.timer-page__scramble button') as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.timer-page__scramble')?.textContent).toContain('F R U');
    });
  });

  describe('inspection', () => {
    beforeEach(() => localStorage.setItem('rubiks-companion.inspection', 'on'));
    afterEach(() => vi.restoreAllMocks());

    async function inspectFor(elapsedMs: number): Promise<void> {
      await createPage();
      const clock = vi.spyOn(performance, 'now').mockReturnValue(1_000);
      key('keydown', 1_000);
      key('keyup', 1_100);
      clock.mockReturnValue(1_000 + elapsedMs);
    }

    it('counts down the seconds left over a bar', async () => {
      await inspectFor(6_000);

      await expectText('.timer-page__time', '9');
      expect(element.querySelector('.timer-page__countdown')).not.toBeNull();
    });

    it('shows only the judge calls without the countdown, as in competition', async () => {
      localStorage.setItem('rubiks-companion.inspection-countdown', 'off');
      await inspectFor(9_000);

      await expectText('.timer-page__call', '8 seconds');
      expect(element.querySelector('.timer-page__countdown')).toBeNull();
    });

    it('warns of the +2 after 15 seconds', async () => {
      await inspectFor(15_500);

      await expectText('.timer-page__stage', 'Over 15 seconds');
      expect(element.querySelector('.timer-page__time')?.textContent?.trim()).toBe('+2');
    });
  });

  describe('scramble modes', () => {
    async function solve(): Promise<SolvesService> {
      key('keydown', 1_000);
      key('keyup', 1_500);
      key('keydown', 3_000, 'KeyA');
      key('keyup', 3_100, 'KeyA');
      const solves = TestBed.inject(SolvesService);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));

      return solves;
    }

    it('times without any scramble in the "none" mode', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'none');
      await createPage(async () => {
        throw new Error('no scramble should be asked for');
      }, false);

      const solves = await solve();

      expect(element.querySelector('.timer-page__scramble')).toBeNull();
      expect(solves.solves()[0].scramble).toBeNull();
    });

    it('records the typed scramble, then empties the field', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'typed');
      await createPage(undefined, false);
      fixture.detectChanges();
      const field = element.querySelector('textarea') as HTMLTextAreaElement;
      field.value = "  R U R' U'  ";
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await vi.waitFor(() => expect(fixture.componentInstance['typedState']()).toBe('valid'));

      const solves = await solve();
      fixture.detectChanges();

      expect(solves.solves()[0].scramble).toEqual({ moves: "R U R' U'", source: 'typed' });
      expect(field.value).toBe('');
    });

    it('refuses to start while the typed scramble is not valid notation', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'typed');
      await createPage(undefined, false);
      fixture.detectChanges();
      const field = element.querySelector('textarea') as HTMLTextAreaElement;
      field.value = "R U'; DROP TABLE solves";
      field.dispatchEvent(new Event('input'));

      await expectText(
        '.timer-page__typed-error',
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
            '.timer-page__move, .timer-page__move-tool',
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
      expect(element.querySelectorAll('.timer-page__move')).toHaveLength(18);
    });

    it('leaves the space bar to the field while a scramble is typed', async () => {
      localStorage.setItem('rubiks-companion.scrambles', 'typed');
      await createPage(undefined, false);
      fixture.detectChanges();
      const field = element.querySelector('textarea') as HTMLTextAreaElement;

      const event = new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        bubbles: true,
        cancelable: true,
      });
      field.dispatchEvent(event);
      fixture.detectChanges();

      expect(event.defaultPrevented).toBe(false);
      expect(element.querySelector('.timer-page--focused')).toBeNull();
    });
  });

  describe('latest solves', () => {
    // Each solve waits for the next scramble, as the timer does.
    async function solveTimes(...times: number[]): Promise<void> {
      const solves = TestBed.inject(SolvesService);
      let at = 1_000;
      for (const [index, time] of times.entries()) {
        await expectText('.timer-page__scramble', "R U R' U'");
        key('keydown', at);
        key('keyup', at + 500);
        key('keydown', at + 500 + time, 'KeyA');
        key('keyup', at + 600 + time, 'KeyA');
        await vi.waitFor(() => expect(solves.solves()).toHaveLength(index + 1));
        at += time + 10_000;
      }
      fixture.detectChanges();
    }

    const rows = () =>
      [...element.querySelectorAll('.timer-page__row')].map((row) =>
        [...row.querySelectorAll('.timer-page__number, .timer-page__solve-time')]
          .map((cell) => cell.textContent?.trim())
          .join(' '),
      );

    const openOptions = (index = 0): void => {
      (element.querySelectorAll('.timer-page__more')[index] as HTMLButtonElement).click();
      fixture.detectChanges();
    };

    // Unfolded to the latest three: folded, a phone shows only the last solve.
    beforeEach(() => {
      localStorage.setItem('rubiks-companion.stats-level', 'latest');

      return createPage();
    });
    afterEach(() => vi.useRealTimers());

    it('lists only the last 3 solves, numbered in the session', async () => {
      await solveTimes(10_000, 11_000, 12_000, 13_000);

      expect(rows()).toEqual(['4 13.00', '3 12.00', '2 11.00']);
    });

    it('folds the stats on a phone, then unfolds them step by step, up to every solve', async () => {
      await solveTimes(10_000, 11_000, 12_000, 13_000);
      const handle = element.querySelector('.timer-page__handle') as HTMLButtonElement;
      const press = (key: string): void => {
        handle.dispatchEvent(new KeyboardEvent('keydown', { key }));
        fixture.detectChanges();
      };

      press('ArrowDown');
      expect(rows()).toEqual(['4 13.00']);
      expect(localStorage.getItem('rubiks-companion.stats-level')).toBe('folded');

      handle.click();
      fixture.detectChanges();
      expect(rows()).toHaveLength(3);

      press('ArrowUp');
      expect(element.querySelector('.timer-page__panel--full')).not.toBeNull();
      expect(element.querySelectorAll('.history-list__row')).toHaveLength(4);
      expect(localStorage.getItem('rubiks-companion.stats-level')).toBe('latest');
    });

    it('folds down to focus mode, without the tab bar or the top bar, and back', async () => {
      await solveTimes(10_000);
      const handle = element.querySelector('.timer-page__handle') as HTMLButtonElement;
      const focusMode = TestBed.inject(FocusModeService);
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      fixture.detectChanges();

      expect(focusMode.on()).toBe(true);
      expect(element.querySelector('.timer-page--focus-mode')).not.toBeNull();
      expect(localStorage.getItem('rubiks-companion.stats-level')).toBe('focus');

      handle.click();
      fixture.detectChanges();
      expect(focusMode.on()).toBe(false);
      expect(rows()).toEqual(['1 10.00']);
    });

    it('follows a finger up the grip, then settles one step higher', async () => {
      await solveTimes(10_000, 11_000, 12_000, 13_000);
      const handle = element.querySelector('.timer-page__handle') as HTMLButtonElement;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      handle.setPointerCapture = () => undefined;
      const panel = element.querySelector('.timer-page__panel') as HTMLElement;
      // jsdom lays nothing out: a folded panel on a 768 px high window.
      panel.getBoundingClientRect = () => ({ height: 150, bottom: 700 }) as DOMRect;

      handle.dispatchEvent(new PointerEvent('pointerdown', { clientY: 700 }));
      handle.dispatchEvent(new PointerEvent('pointermove', { clientY: 690 }));
      handle.dispatchEvent(new PointerEvent('pointermove', { clientY: 590 }));
      fixture.detectChanges();
      expect(panel.classList).toContain('timer-page__panel--dragging');
      expect(panel.style.height).toBe('250px');

      handle.dispatchEvent(new PointerEvent('pointerup', { clientY: 590 }));
      handle.click();
      fixture.detectChanges();
      expect(panel.classList).not.toContain('timer-page__panel--dragging');
      expect(rows()).toHaveLength(3);
    });

    it('settles a released drag on the nearest step, from focus to the whole history', async () => {
      await solveTimes(10_000);
      const handle = element.querySelector('.timer-page__handle') as HTMLButtonElement;
      handle.setPointerCapture = () => undefined;
      const panel = element.querySelector('.timer-page__panel') as HTMLElement;
      // jsdom lays nothing out: an unfolded panel on a 768 px high window.
      panel.getBoundingClientRect = () => ({ height: 300, bottom: 700 }) as DOMRect;
      const drag = (to: number): void => {
        handle.dispatchEvent(new PointerEvent('pointerdown', { clientY: 400 }));
        handle.dispatchEvent(new PointerEvent('pointermove', { clientY: 410 }));
        handle.dispatchEvent(new PointerEvent('pointermove', { clientY: to }));
        handle.dispatchEvent(new PointerEvent('pointerup', { clientY: to }));
        handle.click();
        fixture.detectChanges();
      };

      drag(800);
      expect(element.querySelector('.timer-page__panel--focus')).not.toBeNull();

      panel.getBoundingClientRect = () => ({ height: 44, bottom: 768 }) as DOMRect;
      drag(-400);
      expect(element.querySelector('.timer-page__panel--full')).not.toBeNull();
    });

    it('lists every solve in the desktop column, with no link to the history', async () => {
      wide.next(true);
      await solveTimes(...Array.from({ length: 14 }, (_, index) => 10_000 + index * 1_000));

      expect(rows()).toHaveLength(14);
      expect(element.querySelector('.timer-page__all')).toBeNull();
      expect(element.querySelector('.timer-page__panel-title')?.textContent?.trim()).toBe(
        '14 solves',
      );
    });

    it('folds the desktop column, and remembers it', async () => {
      wide.next(true);
      await solveTimes(10_000);
      (element.querySelector('.timer-page__panel-toggle') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.timer-page__panel--collapsed')).not.toBeNull();
      expect(element.querySelector('.timer-page__solve-time')?.textContent).toBe('10.00');
      expect(localStorage.getItem('rubiks-companion.solves-panel-collapsed')).toBe('true');
      localStorage.removeItem('rubiks-companion.solves-panel-collapsed');
    });

    it('gives the last solve a penalty from the number keys', async () => {
      await solveTimes(10_000);

      key('keydown', 20_000, 'Digit2');
      await expectText('.timer-page__solve-time', '12.00+');
      key('keydown', 21_000, 'Digit3');
      await expectText('.timer-page__solve-time', 'DNF');
    });

    it('offers the smart cube only for a cube marked smart', async () => {
      const cubes = TestBed.inject(CubesService);
      expect(element.querySelector('[aria-label="Smart cube"]')).toBeNull();

      await cubes.addCube('GAN', '333', true);
      fixture.detectChanges();

      expect(element.querySelector('[aria-label="Smart cube"]')).not.toBeNull();
    });

    it('stops on the move that solves the connected cube', async () => {
      const solves = TestBed.inject(SolvesService);
      const cube = TestBed.inject(SmartCubeService);
      await expectText('.timer-page__scramble', "R U R' U'");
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
      fixture.detectChanges();
      expect(element.querySelector('.timer-page__pad--holding')).not.toBeNull();
    });

    it('shows the connected cube, and opens it larger', () => {
      expect(element.querySelector('.timer-page__live')).toBeNull();

      TestBed.inject(SmartCubeService).status.set('connected');
      fixture.detectChanges();
      (element.querySelector('.timer-page__live') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.cube-view')?.hasAttribute('open')).toBe(true);
      expect(element.querySelectorAll('.cube-view .cube-net__sticker')).toHaveLength(54);
    });

    it('opens the timer options from the gear', () => {
      (element.querySelector('[aria-label="Timer options"]') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.timer-options')?.hasAttribute('open')).toBe(true);
    });

    it('lists the shortcuts on ?', async () => {
      const event = new KeyboardEvent('keydown', { key: '?', code: 'Slash', cancelable: true });
      document.dispatchEvent(event);
      fixture.detectChanges();

      expect(element.querySelector('.timer-page__shortcuts')?.hasAttribute('open')).toBe(true);
      expect(element.querySelectorAll('.timer-page__shortcut').length).toBe(8);
    });

    it('shows the time, date and scramble of a solve in its options', async () => {
      await solveTimes(10_000);
      openOptions();

      expect(element.querySelector('.solve-sheet__title')?.textContent?.trim()).toBe('Solve 1');
      expect(element.querySelector('.solve-sheet__time')?.textContent).toBe('10.00');
      expect(element.querySelector('.solve-sheet__moves')?.textContent).toBe("R U R' U'");
    });

    it('deletes a solve from its options, then brings it back with undo', async () => {
      await solveTimes(10_000, 11_000);
      openOptions();
      (element.querySelector('.solve-sheet__action--danger') as HTMLButtonElement).click();

      await expectText('.undo-toast__text', 'Solve 2 deleted');
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(rows()).toEqual(['1 10.00']);
      });

      (element.querySelector('.undo-toast__button') as HTMLButtonElement).click();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(rows()).toEqual(['2 11.00', '1 10.00']);
      });
      expect(element.querySelector('.undo-toast')).toBeNull();
    });

    it('hides the undo message after a few seconds', async () => {
      await solveTimes(10_000);
      vi.useFakeTimers();
      openOptions();
      (element.querySelector('.solve-sheet__action--danger') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(element.querySelector('.undo-toast')).not.toBeNull();

      vi.advanceTimersByTime(6_000);
      fixture.detectChanges();

      expect(element.querySelector('.undo-toast')).toBeNull();
    });

    it('moves a solve to another session of the same cube and event', async () => {
      await solveTimes(10_000);
      const cubes = TestBed.inject(CubesService);
      const session = cubes.session();
      await cubes.addSession(session?.cubeId as string, '333', 'Training', 'green');
      openOptions();

      (element.querySelector('.solve-sheet__action') as HTMLButtonElement).click();
      fixture.detectChanges();
      const confirm = element.querySelector('.solve-sheet__confirm') as HTMLButtonElement;
      expect(confirm.textContent?.trim()).toBe('Move to Training');
      confirm.click();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(element.querySelector('.timer-page__row')).toBeNull();
      });
    });

    it('moves a selection from the full panel', async () => {
      await solveTimes(10_000, 11_000);
      const cubes = TestBed.inject(CubesService);
      await cubes.addSession(cubes.session()?.cubeId as string, '333', 'Training', 'green');

      const handle = element.querySelector('.timer-page__handle') as HTMLButtonElement;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      fixture.detectChanges();
      (element.querySelector('.history-list__link') as HTMLButtonElement).click();
      fixture.detectChanges();
      element.querySelectorAll<HTMLInputElement>('.history-list__check input')[0].click();
      fixture.detectChanges();
      (element.querySelector('.history-list__bar-move') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.solve-sheet__title')?.textContent?.trim()).toBe(
        'Move 1 solve',
      );
      (element.querySelector('.solve-sheet__confirm') as HTMLButtonElement).click();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(element.querySelectorAll('.history-list__row')).toHaveLength(1);
      });
      expect(element.querySelector('.history-list__bar')).toBeNull();
    });

    it('says when no other session can take the solve', async () => {
      await solveTimes(10_000);
      openOptions();
      (element.querySelector('.solve-sheet__action') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.solve-sheet__empty')?.textContent?.trim()).toBe(
        'This cube has no other session for this event yet.',
      );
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

    const phase = (): string =>
      (fixture.componentInstance as unknown as { phase(): string }).phase();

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
      await expectText('.timer-page__scramble', 'Scrambled!');

      await play('D', 5_000);
      expect(phase()).toBe('running');
      expect(element.querySelector('.timer-page__scramble')?.textContent?.trim()).toBe(SCRAMBLE);

      await solveFrom(6_000);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
      expect(solves.solves()[0]).toMatchObject({
        timeMs: 5_000,
        penalty: 'none',
        scramble: { moves: SCRAMBLE, source: 'generated' },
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
        expect(element.querySelector('.timer-page__scramble')?.textContent).toContain('Scrambled!');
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
          expect(element.querySelector('.timer-page__countdown')).not.toBeNull();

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
        });
        expect(phase()).toBe('idle');
        expect(next).toHaveBeenCalled();
        await expectText('.timer-page__scramble', 'F');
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
      await expectText('.timer-page__scramble', 'Scrambled!');

      await play('D', 1_000);
      expect(phase()).toBe('running');
    });

    it('starts the next solve from the next scramble, without the keys (CA7)', async () => {
      await connect();
      await scramble(1_000);
      await play('D', 2_000);
      await solveFrom(3_000);
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
      await expectText('.timer-page__scramble', SCRAMBLE);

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
      expect(element.querySelector('.timer-page__scramble')?.textContent?.trim()).toBe(SCRAMBLE);
    });

    it('starts nothing blindfolded (CA9)', async () => {
      await connect();
      const cubes = TestBed.inject(CubesService);
      const blind = await cubes.addSession(cubes.cube()?.id ?? '', '333bf', null, 'red');
      cubes.select(blind.id);
      await fixture.whenStable();
      await expectText('.timer-page__scramble', SCRAMBLE);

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
