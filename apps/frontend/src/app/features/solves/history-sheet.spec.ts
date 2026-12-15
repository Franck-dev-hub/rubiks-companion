import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NOW } from '../../core/clock';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import {
  stubDialog,
  translocoTesting,
  translocoTestingProviders,
} from '../../../testing/transloco-testing';
import { HistorySheet } from './history-sheet';
import { Solve } from './solve';
import { SolvesService } from './solves.service';

const at = (month: number, day: number, hour = 12): number =>
  new Date(2026, month - 1, day, hour).getTime();

describe('HistorySheet', () => {
  let fixture: ComponentFixture<HistorySheet>;
  let element: HTMLElement;
  let solves: SolvesService;
  let clock: number;

  const text = (selector: string): string[] =>
    [...element.querySelectorAll(selector)].map((node) => node.textContent?.trim() ?? '');

  async function createSheet(times: { at: number; ms: number }[]): Promise<void> {
    clock = at(12, 14, 20);
    TestBed.configureTestingModule({
      imports: [HistorySheet, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`history-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
        { provide: NOW, useValue: () => clock },
      ],
    });
    solves = TestBed.inject(SolvesService);
    await solves.load();
    for (const time of times) {
      clock = time.at;
      await solves.add({ scramble: null, timeMs: time.ms, penalty: 'none', source: 'manual' });
    }
    clock = at(12, 14, 20);
    fixture = TestBed.createComponent(HistorySheet);
    element = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.open();
    fixture.detectChanges();
  }

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  it('groups the solves by day, newest first, with each day mean', async () => {
    await createSheet([
      { at: at(12, 10), ms: 13_000 },
      { at: at(12, 13), ms: 12_000 },
      { at: at(12, 14, 9), ms: 10_000 },
      { at: at(12, 14, 18), ms: 12_000 },
    ]);

    expect(text('.history-sheet__title')).toEqual(['4 solves']);
    expect(text('.history-sheet__day-head > span:first-child')).toEqual([
      'Today',
      'Yesterday',
      'Thursday 10 December',
    ]);
    expect(text('.history-sheet__summary')[0]).toBe('2 solves, mean 11.00');
    expect(text('.history-sheet__number')).toEqual(['4', '3', '2', '1']);
  });

  it('offers a scrubber once the history spans 3 days, and jumps to a day', async () => {
    await createSheet([
      { at: at(12, 10), ms: 13_000 },
      { at: at(12, 13), ms: 12_000 },
      { at: at(12, 14), ms: 10_000 },
    ]);

    expect(text('.history-sheet__mark')).toEqual(['Today', 'Yest.', '10 Dec']);
    (element.querySelectorAll('.history-sheet__mark')[2] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(element.querySelector('[aria-current="true"]')?.textContent?.trim()).toBe('10 Dec');
  });

  it('has no scrubber for 2 days or less', async () => {
    await createSheet([
      { at: at(12, 13), ms: 12_000 },
      { at: at(12, 14), ms: 10_000 },
    ]);

    expect(element.querySelector('.history-sheet__scrubber')).toBeNull();
  });

  describe('selection', () => {
    beforeEach(() =>
      createSheet([
        { at: at(12, 13), ms: 12_000 },
        { at: at(12, 14, 9), ms: 10_000 },
        { at: at(12, 14, 18), ms: 11_000 },
      ]),
    );

    function select(...indexes: number[]): void {
      (element.querySelector('.history-sheet__link') as HTMLButtonElement).click();
      fixture.detectChanges();
      const boxes = element.querySelectorAll<HTMLInputElement>('.history-sheet__check input');
      for (const index of indexes) {
        boxes[index].click();
      }
      fixture.detectChanges();
    }

    it('deletes the selected solves at once, then brings them back with undo', async () => {
      select(0, 2);
      expect(text('.history-sheet__bar-text')).toEqual(['2 selected']);

      (element.querySelector('.history-sheet__bar-delete') as HTMLButtonElement).click();
      await vi.waitFor(() =>
        expect(solves.solves().map((solve) => solve.timeMs)).toEqual([10_000]),
      );
      fixture.detectChanges();
      expect(text('.undo-toast__text')).toEqual(['2 solves deleted']);
      expect(element.querySelector('.history-sheet__bar')).toBeNull();

      (element.querySelector('.undo-toast__button') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(3));
    });

    it('asks to move the selected solves', () => {
      const moved: Solve[][] = [];
      fixture.componentInstance.moveSolves.subscribe((list) => moved.push(list));
      select(1);

      (element.querySelector('.history-sheet__bar-move') as HTMLButtonElement).click();

      expect(moved.map((list) => list.map((solve) => solve.timeMs))).toEqual([[10_000]]);
    });

    it('selects every solve at once, then none', () => {
      select();
      const all = (): HTMLButtonElement =>
        element.querySelector('.history-sheet__select-all button') as HTMLButtonElement;

      all().click();
      fixture.detectChanges();
      expect(text('.history-sheet__bar-text')).toEqual(['3 selected']);
      expect(all().textContent?.trim()).toBe('Deselect all');

      all().click();
      fixture.detectChanges();
      expect(text('.history-sheet__bar-text')).toEqual(['0 selected']);
    });

    it('cannot act on an empty selection', () => {
      select();

      expect(
        (element.querySelector('.history-sheet__bar-delete') as HTMLButtonElement).disabled,
      ).toBe(true);
    });
  });

  it('marks a solve +2 from its row', async () => {
    await createSheet([{ at: at(12, 14), ms: 10_000 }]);

    (element.querySelector('.history-sheet__penalty') as HTMLButtonElement).click();

    await vi.waitFor(() => expect(solves.solves()[0].penalty).toBe('+2'));
  });
});
