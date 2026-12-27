import { stubDialog } from '../../../../testing/dialog';
import { TimerPageHarness, key } from '../timer-page.harness';

describe('LatestSolves', () => {
  const page = new TimerPageHarness();
  let element: HTMLElement;
  const createPage = async (...args: Parameters<TimerPageHarness['create']>): Promise<void> => {
    await page.create(...args);
    ({ element } = page);
  };
  const expectText = (selector: string, text: string): Promise<void> =>
    page.expectText(selector, text);

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  describe('with a scramble', () => {
    beforeEach(() => createPage());

    it('marks the last solve +2', async () => {
      key('keydown', 1_000);
      key('keyup', 1_500);
      key('keydown', 11_500);
      key('keyup', 11_600);
      await expectText('.latest-solves__solve-time', '10.00');

      (element.querySelector('.latest-solves__penalty') as HTMLButtonElement).click();

      await expectText('.latest-solves__solve-time', '12.00+');
      expect(element.querySelector('.stats-panel__stat--best dd')?.textContent?.trim()).toBe(
        '12.00',
      );
      expect(element.querySelector('.timer-pad__time')?.textContent).toBe('12.00+');
    });
  });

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

    it('lists only the last 3 solves, numbered in the session', async () => {
      await page.solveTimes(10_000, 11_000, 12_000, 13_000);

      expect(rows()).toEqual(['4 13.00', '3 12.00', '2 11.00']);
    });
  });
});
