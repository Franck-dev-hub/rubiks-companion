import { TestBed } from '@angular/core/testing';
import { stubDialog } from '../../../../testing/dialog';
import { SolvesService } from '../../../shared/solves/solves.service';
import { TimerPageHarness, key } from '../timer-page.harness';

describe('TypedTime', () => {
  const page = new TimerPageHarness();

  beforeAll(stubDialog);
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('rubiks-companion.time-entry', 'typed');
    let count = 0;
    await page.create(async () => `scramble ${++count}`);
  });

  const field = () => page.element.querySelector<HTMLInputElement>('.typed-time__field')!;
  const type = (text: string): void => {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    page.fixture.detectChanges();
  };
  const penalty = (label: string): void => {
    [...page.element.querySelectorAll<HTMLButtonElement>('.typed-time__penalty')]
      .find((each) => each.textContent?.trim() === label)!
      .click();
    page.fixture.detectChanges();
  };
  const save = (): void => {
    page.element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    page.fixture.detectChanges();
  };
  const note = () => page.element.querySelector('.typed-time__note')?.textContent?.trim();
  const result = () => page.element.querySelector('.typed-time__result')?.textContent;

  it('saves the time with the scramble shown, then asks for the next one', async () => {
    const solves = TestBed.inject(SolvesService);
    type('1234');
    expect(field().value).toBe('12.34');
    save();

    await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
    expect(solves.solves()[0]).toMatchObject({
      timeMs: 12_340,
      penalty: 'none',
      source: 'typed',
      scramble: { moves: 'scramble 1' },
    });
    page.fixture.detectChanges();
    expect(field().value).toBe('');
    await page.expectText('.scramble-bar__scramble', 'scramble 2');
  });

  it('shows the penalty in the time, and saves the time without it', async () => {
    type('500');
    penalty('DNF');
    expect(result()).toBe('DNF');
    penalty('+2');
    expect(result()).toBe('7.00+');
    save();

    const solves = TestBed.inject(SolvesService);
    await vi.waitFor(() => expect(solves.solves()).toHaveLength(1));
    expect(solves.solves()[0]).toMatchObject({ timeMs: 5_000, penalty: '+2' });
    expect(result()).toBeUndefined();
  });

  it('says why a time is not saved', () => {
    save();
    expect(note()).toBe('Type a time first.');

    type('17500');
    expect(note()).toBe('Seconds only go up to 59.');
    save();
    expect(TestBed.inject(SolvesService).solves()).toEqual([]);
  });

  it('leaves the space bar to the buttons, and starts no timer', () => {
    expect(key('keydown', 1_000).defaultPrevented).toBe(false);
    expect(page.element.querySelector('app-timer-pad')).toBeNull();
  });
});
