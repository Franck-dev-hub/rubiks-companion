import { stubDialog } from '../../../../testing/dialog';
import { TimerPageHarness } from '../timer-page.harness';
import { ScrambleState } from './scramble-state.service';

describe('ScrambleButton', () => {
  const page = new TimerPageHarness();
  const showPopover = vi.fn();
  const button = () => page.element.querySelector<HTMLButtonElement>('.scramble-button')!;
  const step = (index: number) =>
    page.element.querySelectorAll<HTMLButtonElement>('.scramble-button__step')[index];
  const shows = (scramble: string) => page.expectText('.scramble-bar__scramble', scramble);
  const press = (code: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: code, code, cancelable: true }));
    page.fixture.detectChanges();
  };

  beforeAll(() => {
    stubDialog();
    HTMLElement.prototype.showPopover = showPopover;
  });
  beforeEach(async () => {
    localStorage.clear();
    showPopover.mockClear();
    let calls = 0;
    // The one shown, then the one prepared for the next solve.
    await page.create(async () => `R${++calls}`);
    await shows('R1');
  });
  afterEach(() => vi.useRealTimers());

  it('goes back to the scrambles already shown, and forward again', async () => {
    expect([step(0).disabled, step(1).disabled]).toEqual([true, true]);
    button().click();
    await shows('R2');
    expect([step(0).disabled, step(1).disabled]).toEqual([false, true]);

    step(0).click();
    await shows('R1');
    expect([step(0).disabled, step(1).disabled]).toEqual([true, false]);
    step(1).click();
    await shows('R2');

    press('ArrowLeft');
    await shows('R1');
    press('ArrowRight');
    await shows('R2');
  });

  it('gives a new scramble after a step back, and keeps the others', async () => {
    button().click();
    await shows('R2');
    step(0).click();
    button().click();
    await shows('R3');
    step(0).click();
    await shows('R2');
  });

  it('opens its menu on a hold, without a new scramble', async () => {
    vi.useFakeTimers();
    button().dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    vi.advanceTimersByTime(500);
    expect(showPopover).toHaveBeenCalledOnce();
    button().dispatchEvent(new MouseEvent('pointerup'));
    button().click();
    vi.useRealTimers();
    await shows('R1');

    button().dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    button().dispatchEvent(new MouseEvent('pointerup'));
    button().click();
    await shows('R2');
  });

  it('drops a scramble still awaited when another is asked for', async () => {
    const state = page.service(ScrambleState);
    const awaited = state.nextScramble();
    state.previousScramble();
    await awaited;

    expect(state.scramble()).toBe('R1');
  });
});
