import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { Drill } from '../../../core/drill';
import { LOCAL_STORE, openLocalStore } from '../../../core/local-store';
import { StatsPeriod } from '../../../shared/charts/stats-period.service';
import { TrainingScope } from './training-scope.service';
import { TrainingStats } from './training-stats';

const WEEK = 7 * 24 * 60 * 60 * 1000;

describe('TrainingStats', () => {
  let fixture: ComponentFixture<TrainingStats>;
  let element: HTMLElement;

  async function render(drills: Partial<Drill>[]): Promise<void> {
    const store = openLocalStore(`training-${Math.random()}`);
    await (
      await store
    ).putAll(
      'drills',
      drills.map((drill, index) => ({
        id: `${index}`,
        caseId: 'pll/t',
        setId: 'pll',
        recognitionMs: 1000,
        executionMs: 2000,
        failed: false,
        createdAt: Date.now() - 1000,
        updatedAt: 0,
        deletedAt: null,
        ...drill,
      })),
    );
    TestBed.configureTestingModule({
      imports: [TrainingStats, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        { provide: LOCAL_STORE, useValue: store },
      ],
    });
    fixture = TestBed.createComponent(TrainingStats);
    element = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('app-stats-headline, .training-stats')).not.toBeNull();
    });
  }

  const text = (selector: string) =>
    element.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  it('sends someone who never trained to the trainer', async () => {
    await render([]);

    expect(text('.stats-headline__title')).toBe('No timed case yet');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/en-GB/trainer');
  });

  it('ranks the slowest cases of the last set and trains exactly those', async () => {
    await render([
      { caseId: 'pll/t' },
      { caseId: 'pll/y', executionMs: 4000 },
      { caseId: 'cross/1', setId: 'cross', createdAt: Date.now() - WEEK },
    ]);

    expect(TestBed.inject(TrainingScope).set()?.id).toBe('pll');
    const names = [...element.querySelectorAll('.training-stats__name')];
    expect(names.map((name) => name.textContent)).toEqual(['Y-perm', 'T-perm']);
    const link = element.querySelector('.training-stats__train')!;
    expect(decodeURIComponent(link.getAttribute('href')!)).toBe(
      '/en-GB/trainer/pll/drill?cases=pll/y,pll/t',
    );
  });

  it('speaks of planning for a cross', async () => {
    await render([{ caseId: 'pll/t' }, { caseId: 'cross/1', setId: 'cross', recognitionMs: 9000 }]);
    const { set, sets } = TestBed.inject(TrainingScope);
    set.set(sets().find(({ id }) => id === 'cross')!);
    fixture.detectChanges();

    expect(text('.case-times-chart__key')).toContain('Planning');
  });

  it('follows the period', async () => {
    await render([{ createdAt: Date.now() - 20 * WEEK }]);
    expect(element.querySelectorAll('.training-stats__rank')).toHaveLength(1);

    TestBed.inject(StatsPeriod).period.set('month');
    fixture.detectChanges();
    expect(text('.training-stats__empty')).toBe('No drill over this period.');
    expect(element.querySelector('app-case-times-chart')).toBeNull();
  });
});
