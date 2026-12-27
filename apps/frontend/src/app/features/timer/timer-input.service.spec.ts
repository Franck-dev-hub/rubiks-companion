import { ComponentFixture } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { TimerPage } from './timer-page';
import { TimerPageHarness, generatorReturning, key } from './timer-page.harness';

describe('TimerInput', () => {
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

    it('times a solve with the space bar and lists it', async () => {
      key('keydown', 1_000);
      key('keyup', 1_500);
      key('keydown', 13_840, 'KeyA');
      key('keyup', 13_900);

      await expectText('.latest-solves__solve-time', '12.34');
      expect(element.querySelector('.timer-pad__time')?.textContent).toBe('12.34');
      expect(element.querySelector('.latest-solves__number')?.textContent).toBe('1');
    });

    it('prevents the page from scrolling on the space bar', () => {
      expect(key('keydown', 1_000).defaultPrevented).toBe(true);
    });

    it('does not arm a hold cut by the window losing focus', async () => {
      key('keydown', 1_000);
      window.dispatchEvent(new Event('blur'));
      key('keyup', 1_500);
      key('keydown', 5_000, 'KeyA');
      fixture.detectChanges();

      expect(element.querySelector('.timer-pad__time')?.textContent).toBe('0.00');
      expect(element.querySelector('.latest-solves__solve-time')).toBeNull();
    });

    it('does not arm a hold cut by a pointer cancel', () => {
      const pad = element.querySelector('.timer-pad') as HTMLElement;
      key('keydown', 1_000);
      pad.dispatchEvent(new Event('pointercancel'));
      key('keyup', 1_500);
      fixture.detectChanges();

      expect(element.querySelector('.timer-pad--armed')).toBeNull();
      expect(element.querySelector('.timer-pad__time')?.textContent).toBe('0.00');
    });
  });

  it('starts a new hold after a stop with another key', async () => {
    await createPage();

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 3_000, 'KeyA');
    key('keyup', 3_100, 'KeyA');
    await expectText('.latest-solves__solve-time', '1.50');

    key('keydown', 4_000);
    fixture.detectChanges();

    expect(element.querySelector('.timer-pad--holding, .timer-pad--armed')).not.toBeNull();
  });

  it('ignores a hold while the scramble is not ready', async () => {
    await createPage(generatorReturning(new Promise(() => undefined)), false);

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 5_000, 'KeyA');
    fixture.detectChanges();

    expect(element.querySelector('.timer-pad__time')?.textContent).toBe('0.00');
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

  describe('latest solves', () => {
    // Unfolded to the latest three: folded, a phone shows only the last solve.
    beforeEach(() => {
      localStorage.setItem('rubiks-companion.stats-level', 'latest');

      return createPage();
    });
    afterEach(() => vi.useRealTimers());

    it('gives the last solve a penalty from the number keys', async () => {
      await page.solveTimes(10_000);

      key('keydown', 20_000, 'Digit2');
      await expectText('.latest-solves__solve-time', '12.00+');
      key('keydown', 21_000, 'Digit3');
      await expectText('.latest-solves__solve-time', 'DNF');
    });
  });
});
