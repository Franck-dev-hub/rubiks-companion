import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../testing/dialog';
import { TimerPage } from './timer-page';
import { TimerPageHarness, key } from './timer-page.harness';
import { SolvesService } from '../../shared/solves/solves.service';
import { ScrambleState } from './scramble/scramble-state.service';

describe('TimerClock', () => {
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

  it('records each solve with the scramble shown when it started', async () => {
    let count = 0;
    await createPage(async () => `scramble ${++count}`);

    key('keydown', 1_000);
    key('keyup', 1_500);
    key('keydown', 3_000, 'KeyA');
    key('keyup', 3_100);
    await expectText('.scramble-bar__scramble', 'scramble 2');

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

      expect(element.querySelector('.scramble-bar__scramble')).toBeNull();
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
      await vi.waitFor(() => expect(page.service(ScrambleState).typedState()).toBe('valid'));

      const solves = await solve();
      fixture.detectChanges();

      expect(solves.solves()[0].scramble).toEqual({ moves: "R U R' U'", source: 'typed' });
      expect(field.value).toBe('');
    });
  });
});
