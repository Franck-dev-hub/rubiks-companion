import { ComponentFixture } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { TimerPage } from '../timer-page';
import { TimerPageHarness, key } from '../timer-page.harness';

describe('TimerPad', () => {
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

    it('colours the time while the space bar is held', () => {
      key('keydown', 1_000);
      fixture.detectChanges();

      expect(
        element.querySelector('.timer-pad__time--holding, .timer-pad__time--armed'),
      ).not.toBeNull();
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

      await expectText('.timer-pad__time', '9');
      expect(element.querySelector('.timer-pad__countdown')).not.toBeNull();
    });

    it('shows only the judge calls without the countdown, as in competition', async () => {
      localStorage.setItem('rubiks-companion.inspection-countdown', 'off');
      await inspectFor(9_000);

      await expectText('.timer-pad__call', '8 seconds');
      expect(element.querySelector('.timer-pad__countdown')).toBeNull();
    });

    it('warns of the +2 after 15 seconds', async () => {
      await inspectFor(15_500);

      await expectText('.timer-pad__stage', 'Over 15 seconds');
      expect(element.querySelector('.timer-pad__time')?.textContent?.trim()).toBe('+2');
    });
  });
});
