import 'fake-indexeddb/auto';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { stubDialog } from '../../../testing/dialog';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { TRAINING_VIEW } from '../../core/training-view';
import { CubesService } from '../../shared/cubes/cubes.service';
import { Solve } from '../../shared/solves/solve';
import { StatsPage } from './stats-page';

const DAY = 24 * 60 * 60 * 1000;

@Component({ selector: 'app-training-stub', template: `<p class="training-stub"></p>` })
class TrainingStub {}

describe('StatsPage', () => {
  let fixture: ComponentFixture<StatsPage>;
  let element: HTMLElement;
  let cubes: CubesService;

  beforeAll(stubDialog);
  beforeEach(() => localStorage.clear());

  // The solves of the first session, then of a second one of the same event.
  async function render(
    first: number,
    second = 0,
    timeMs = (index: number) => 20_000 + index * 100,
  ): Promise<void> {
    const store = openLocalStore(`stats-${Math.random()}`);
    TestBed.configureTestingModule({
      imports: [StatsPage, ...translocoTesting()],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: store },
        {
          provide: TRAINING_VIEW,
          useValue: async () => ({ filters: TrainingStub, stats: TrainingStub }),
        },
      ],
    });
    cubes = TestBed.inject(CubesService);
    await cubes.load();
    const session = cubes.session()!;
    const other = await cubes.addSession(session.cubeId, session.event, 'CFOP', 'green');
    const solves = (id: string, sessionId: string, count: number): Solve[] =>
      Array.from({ length: count }, (_, index) => ({
        id: `${id}-${index}`,
        cubeId: session.cubeId,
        event: session.event,
        sessionId,
        scramble: null,
        timeMs: timeMs(index),
        penalty: 'none',
        source: 'manual',
        moves: null,
        createdAt: Date.now() - (index + 1) * DAY,
        updatedAt: 0,
        deletedAt: null,
      }));
    await (
      await store
    ).putAll('solves', [...solves('a', session.id, first), ...solves('b', other.id, second)]);
    fixture = TestBed.createComponent(StatsPage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('app-solve-stats')).not.toBeNull();
    });
  }

  const text = (selector: string) =>
    element.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  function click(selector: string, label: string): void {
    [...element.querySelectorAll<HTMLButtonElement>(selector)]
      .find((each) => each.textContent?.includes(label))!
      .click();
    fixture.detectChanges();
  }
  const count = () => element.querySelector('.solve-stats__figure--count dd')!.textContent;

  it('shows each record with its age, and an average only once it exists', async () => {
    await render(12);
    const names = [...element.querySelectorAll('.solve-stats__badge')].map((e) => e.textContent);

    expect(names).toEqual(['PB', 'ao5', 'ao12', 'ao100']);
    expect(text('.solve-stats__figure')).toBe('PB20.00 1 day ago');
    expect(element.querySelectorAll('.solve-stats__value')[3].textContent).toBe('-');
  });

  it('shows every session first, then the one chosen, and leaves the timer on its own', async () => {
    await render(30, 20);
    const timed = cubes.session()!.id;

    expect(text('.session-path')).toContain('All');
    expect(count()).toBe('50');

    click('.session-path__part', 'All');
    click('.session-sheet__option', 'CFOP');
    expect(text('.session-path')).toContain('CFOP');
    expect(count()).toBe('20');
    expect(cubes.session()!.id).toBe(timed);

    click('.session-path__part', 'CFOP');
    click('.session-sheet__option', 'All sessions');
    expect(count()).toBe('50');
  });

  it('narrows the whole page to the period, and keeps the older record in sight', async () => {
    await render(30, 0, (index) => (index === 20 ? 10_000 : 20_000));
    click('.period-fields__preset', '7 d');

    expect(count()).toBe('6');
    expect(text('.solve-stats__figure')).toBe('PB20.00 Record 10.00, 3 weeks ago');

    click('.period-fields__preset', '24 h');
    expect(count()).toBe('0');
    expect(text('.time-curve__empty')).toBe('No solve over this period.');
  });

  it('hides a line of the curve from its key', async () => {
    await render(30);
    expect(element.querySelector('.time-curve__average--ao5')).not.toBeNull();

    click('.time-curve__toggle', 'Solves');
    expect(element.querySelector('.time-curve__solves')).toBeNull();
    click('.time-curve__toggle', 'ao5');
    expect(element.querySelector('.time-curve__average--ao5')).toBeNull();
    expect(element.querySelector('.time-curve__average--ao12')).not.toBeNull();
  });

  it('gives the curve and the calendar a table, which follows the period', async () => {
    await render(30);
    const rows = (chart: string) =>
      element.querySelectorAll(`app-${chart} .chart-table__table tbody tr`).length;
    for (const toggle of element.querySelectorAll<HTMLButtonElement>('.chart-table__toggle')) {
      toggle.click();
    }
    fixture.detectChanges();
    expect(element.querySelector('.chart-table__toggle')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
    expect(
      [...element.querySelectorAll('app-time-curve .chart-table__head')].map((e) => e.textContent),
    ).toEqual(['Date', 'Solves', 'Best', 'ao5', 'ao12', 'ao100']);
    expect(rows('time-curve')).toBe(30);
    expect(rows('practice-calendar')).toBe(30);

    click('.period-fields__preset', '7 d');

    expect(rows('time-curve')).toBe(6);
    // The calendar keeps the whole day the period starts in.
    expect(rows('practice-calendar')).toBe(7);
  });

  it('shows any two dates, starting from those of the solves', async () => {
    await render(30);
    const [from, to] = element.querySelectorAll<HTMLInputElement>('input[type="date"]');
    expect(count()).toBe('30');

    from.value = to.value;
    from.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(count()).toBe('1');

    click('.period-fields__preset', 'All');
    expect(count()).toBe('30');
  });

  it('holds every filter in one sheet on a phone, and says what they show', async () => {
    await render(30, 20);
    expect(text('.filter-bar__detail')).toBe('Standard, all, since the start');

    click('.filter-bar', '');
    expect(
      [...element.querySelectorAll('.filter-sheet__label')].map((e) => e.textContent?.trim()),
    ).toEqual(['Cube', 'Event', 'Session']);
    click('.filter-sheet__field', 'Session');
    click('.session-sheet__option', 'CFOP');
    expect(element.querySelector('.filter-sheet')!.hasAttribute('open')).toBe(true);
    expect(text('.filter-sheet__action')).toBe('Show 20 solves');

    click('.filter-sheet__action', 'Show');
    expect(element.querySelector('.filter-sheet')!.hasAttribute('open')).toBe(false);
  });

  it('opens the training view given by the app', async () => {
    await render(4);
    click('.stats-page__views button', 'Training');

    expect(element.querySelector('.training-stub')).not.toBeNull();
  });
});
