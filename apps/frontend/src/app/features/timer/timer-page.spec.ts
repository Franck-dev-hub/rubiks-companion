import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { CubesService } from '../cubes/cubes.service';
import { SolvesService } from '../solves/solves.service';
import { SCRAMBLE_GENERATOR } from './scramble.service';
import { TimerPage } from './timer-page';
import {
  stubDialog,
  translocoTesting,
  translocoTestingProviders,
} from '../../../testing/transloco-testing';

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

  async function createPage(
    generator: () => Promise<string> = async () => "R U R' U'",
    waitForScramble = true,
  ): Promise<void> {
    TestBed.configureTestingModule({
      imports: [TimerPage, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`timer-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
        { provide: SCRAMBLE_GENERATOR, useValue: generator },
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
      expect(element.querySelector('.timer-page__caption')?.textContent).toContain('1 solve');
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

      (element.querySelector('.timer-page__action') as HTMLButtonElement).click();

      await expectText('.timer-page__solve-time', '12.00+');
      expect(element.querySelector('.timer-page__stat--best dd')?.textContent).toBe('12.00');
      expect(element.querySelector('.timer-page__time')?.textContent).toBe('12.00+');
    });
    it('leaves the keys to the settings while they are open', () => {
      (element.querySelector('.timer-page__icon-button') as HTMLButtonElement).click();
      key('keydown', 1_000);
      key('keyup', 1_500);
      fixture.detectChanges();

      expect(element.querySelector('.timer-page--focused')).toBeNull();
    });

    it('starts at once after the settings close', () => {
      (element.querySelector('.timer-page__icon-button') as HTMLButtonElement).click();
      (element.querySelector('.settings-sheet__close') as HTMLButtonElement).click();
      key('keydown', 1_000);
      fixture.detectChanges();

      expect(element.querySelector('.timer-page--focused')).not.toBeNull();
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
});
