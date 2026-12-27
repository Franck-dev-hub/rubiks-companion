import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { TimerPage } from '../timer-page';
import { TimerPageHarness } from '../timer-page.harness';
import { FocusModeService } from '../../../core/focus-mode.service';
import { CubesService } from '../../../shared/cubes/cubes.service';

describe('StatsPanel', () => {
  const page = new TimerPageHarness();
  let fixture: ComponentFixture<TimerPage>;
  let element: HTMLElement;
  const createPage = async (...args: Parameters<TimerPageHarness['create']>): Promise<void> => {
    await page.create(...args);
    ({ fixture, element } = page);
  };

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  describe('latest solves', () => {
    // Unfolded to the latest three: folded, a phone shows only the last solve.
    beforeEach(() => {
      localStorage.setItem('rubiks-companion.stats-level', 'latest');

      return createPage();
    });
    afterEach(() => vi.useRealTimers());

    const rows = () =>
      [...element.querySelectorAll('.latest-solves__row')].map((row) =>
        [...row.querySelectorAll('.latest-solves__number, .latest-solves__solve-time')]
          .map((cell) => cell.textContent?.trim())
          .join(' '),
      );

    it('folds the stats on a phone, then unfolds them step by step, up to every solve', async () => {
      await page.solveTimes(10_000, 11_000, 12_000, 13_000);
      const handle = element.querySelector('.stats-panel__handle') as HTMLButtonElement;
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
      expect(element.querySelector('.stats-panel--full')).not.toBeNull();
      expect(element.querySelectorAll('.history-list__row')).toHaveLength(4);
      expect(localStorage.getItem('rubiks-companion.stats-level')).toBe('latest');
    });

    it('folds down to focus mode, without the tab bar or the top bar, and back', async () => {
      await page.solveTimes(10_000);
      const handle = element.querySelector('.stats-panel__handle') as HTMLButtonElement;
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
      await page.solveTimes(10_000, 11_000, 12_000, 13_000);
      const handle = element.querySelector('.stats-panel__handle') as HTMLButtonElement;
      handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      handle.setPointerCapture = () => undefined;
      const panel = element.querySelector('.stats-panel') as HTMLElement;
      // jsdom lays nothing out: a folded panel on a 768 px high window.
      panel.getBoundingClientRect = () => ({ height: 150, bottom: 700 }) as DOMRect;

      handle.dispatchEvent(new PointerEvent('pointerdown', { clientY: 700 }));
      handle.dispatchEvent(new PointerEvent('pointermove', { clientY: 690 }));
      handle.dispatchEvent(new PointerEvent('pointermove', { clientY: 590 }));
      fixture.detectChanges();
      expect(panel.classList).toContain('stats-panel--dragging');
      expect(panel.style.height).toBe('250px');

      handle.dispatchEvent(new PointerEvent('pointerup', { clientY: 590 }));
      handle.click();
      fixture.detectChanges();
      expect(panel.classList).not.toContain('stats-panel--dragging');
      expect(rows()).toHaveLength(3);
    });

    it('settles a released drag on the nearest step, from focus to the whole history', async () => {
      await page.solveTimes(10_000);
      const handle = element.querySelector('.stats-panel__handle') as HTMLButtonElement;
      handle.setPointerCapture = () => undefined;
      const panel = element.querySelector('.stats-panel') as HTMLElement;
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
      expect(element.querySelector('.stats-panel--focus')).not.toBeNull();

      panel.getBoundingClientRect = () => ({ height: 44, bottom: 768 }) as DOMRect;
      drag(-400);
      expect(element.querySelector('.stats-panel--full')).not.toBeNull();
    });

    it('lists every solve in the desktop column, with no link to the history', async () => {
      page.wide.next(true);
      await page.solveTimes(...Array.from({ length: 14 }, (_, index) => 10_000 + index * 1_000));

      expect(rows()).toHaveLength(14);
      expect(element.querySelector('.stats-panel__all')).toBeNull();
      expect(element.querySelector('.stats-panel__title')?.textContent?.trim()).toBe('14 solves');
    });

    it('folds the desktop column, and remembers it', async () => {
      page.wide.next(true);
      await page.solveTimes(10_000);
      (element.querySelector('.stats-panel__toggle') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.stats-panel--collapsed')).not.toBeNull();
      expect(element.querySelector('.latest-solves__solve-time')?.textContent).toBe('10.00');
      expect(localStorage.getItem('rubiks-companion.solves-panel-collapsed')).toBe('true');
      localStorage.removeItem('rubiks-companion.solves-panel-collapsed');
    });

    it('moves a selection from the full panel', async () => {
      await page.solveTimes(10_000, 11_000);
      const cubes = TestBed.inject(CubesService);
      await cubes.addSession(cubes.session()?.cubeId as string, '333', 'Training', 'green');

      const handle = element.querySelector('.stats-panel__handle') as HTMLButtonElement;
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
  });
});
