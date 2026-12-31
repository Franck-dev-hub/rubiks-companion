import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { TimerPage } from './timer-page';
import { TimerPageHarness } from './timer-page.harness';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { CubesService } from '../../shared/cubes/cubes.service';

describe('TimerPage', () => {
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

  describe('latest solves', () => {
    // Unfolded to the latest three: folded, a phone shows only the last solve.
    beforeEach(() => {
      localStorage.setItem('rubiks-companion.stats-level', 'latest');

      return createPage();
    });
    afterEach(() => vi.useRealTimers());

    const rows = () =>
      [...element.querySelectorAll('.latest-solves__row')].map((row) =>
        [...row.querySelectorAll('.latest-solves__number, .solve-result__time')]
          .map((cell) => cell.textContent?.trim())
          .join(' '),
      );

    const openOptions = (index = 0): void => {
      (element.querySelectorAll('.latest-solves__more')[index] as HTMLButtonElement).click();
      fixture.detectChanges();
    };

    it('offers the smart cube only for a cube marked smart', async () => {
      const cubes = TestBed.inject(CubesService);
      expect(element.querySelector('[aria-label="Smart cube"]')).toBeNull();

      await cubes.addCube('GAN', '333', true);
      fixture.detectChanges();

      expect(element.querySelector('[aria-label="Smart cube"]')).not.toBeNull();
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
      expect(element.querySelectorAll('.timer-page__shortcut').length).toBe(9);
    });

    it('shows the time, date and scramble of a solve in its options', async () => {
      await page.solveTimes(10_000);
      openOptions();

      expect(element.querySelector('.solve-sheet__title')?.textContent?.trim()).toBe('Solve 1');
      expect(element.querySelector('.solve-sheet__time')?.textContent).toBe('10.00');
      expect(element.querySelector('.solve-sheet__moves')?.textContent).toBe("R U R' U'");
    });

    it('deletes a solve from its options, then brings it back with undo', async () => {
      await page.solveTimes(10_000, 11_000);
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
      await page.solveTimes(10_000);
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
      await page.solveTimes(10_000);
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
        expect(element.querySelector('.latest-solves__row')).toBeNull();
      });
    });

    it('says when no other session can take the solve', async () => {
      await page.solveTimes(10_000);
      openOptions();
      (element.querySelector('.solve-sheet__action') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.solve-sheet__empty')?.textContent?.trim()).toBe(
        'This cube has no other session for this event yet.',
      );
    });
  });

  describe('on a phone on its side', () => {
    const turn = (): void => {
      page.landscape.next(true);
      fixture.detectChanges();
    };

    it('keeps the screen for the timer, with a gear to its options', async () => {
      await createPage();
      turn();

      expect(element.querySelector('.timer-page--focus-mode')).not.toBeNull();
      expect(element.querySelector('.stats-panel--sideways')).not.toBeNull();
      (element.querySelector('.timer-page__corner') as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(element.querySelector('.timer-options')?.hasAttribute('open')).toBe(true);
    });

    it('keeps its menus and its solves once the landscape timer is off', async () => {
      localStorage.setItem('rubiks-companion.landscape-timer', 'off');
      await createPage();
      turn();

      expect(element.querySelector('.timer-page--focus-mode')).toBeNull();
      expect(element.querySelector('.stats-panel--sideways')).toBeNull();
      expect(element.querySelector('.timer-page__corner')).toBeNull();
    });
  });
});
