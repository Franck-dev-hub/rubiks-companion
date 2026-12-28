import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { TRAINING_VIEW, TrainingView } from '../../core/training-view';
import { PeriodFields } from '../../shared/charts/period-fields';
import { PeriodFilter } from '../../shared/charts/period-filter';
import { PeriodName } from '../../shared/charts/period-name.service';
import { StatsPeriod, isWithin } from '../../shared/charts/stats-period.service';
import { SESSION_CHOICE } from '../../shared/session-picker/session-choice';
import { SessionPath } from '../../shared/session-picker/session-path/session-path';
import {
  SessionField,
  SessionSheet,
} from '../../shared/session-picker/session-sheet/session-sheet';
import { Segments } from '../../shared/ui/segments/segments';
import { SolveStats } from './solve-stats/solve-stats';
import { StatsScope } from './stats-scope.service';

const VIEWS = ['solves', 'training'] as const;

@Component({
  selector: 'app-stats-page',
  imports: [
    NgComponentOutlet,
    PeriodFields,
    PeriodFilter,
    Segments,
    SessionPath,
    SessionSheet,
    SolveStats,
    TranslocoPipe,
  ],
  providers: [StatsScope, { provide: SESSION_CHOICE, useExisting: StatsScope }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stats-page.html',
  styleUrl: './stats-page.scss',
})
export class StatsPage {
  private readonly scope = inject(StatsScope);
  private readonly sheet = viewChild.required(SessionSheet);

  protected readonly periodName = inject(PeriodName).text;
  protected readonly views = VIEWS;
  protected readonly view = signal<string>('solves');
  protected readonly loaded = signal(false);
  protected readonly training = signal<TrainingView | null>(null);
  protected readonly solving = computed(() => this.view() === 'solves');

  private readonly range = inject(StatsPeriod).range;
  protected readonly count = computed(
    () =>
      this.scope.newestFirst().filter(({ createdAt }) => isWithin(this.range(), createdAt)).length,
  );
  protected readonly newest = computed(() => this.scope.newestFirst()[0]?.createdAt ?? null);
  protected readonly oldest = computed(() => this.scope.newestFirst().at(-1)?.createdAt ?? null);

  constructor() {
    void this.scope.load().then(() => this.loaded.set(true));
    void inject(TRAINING_VIEW)().then((view) => this.training.set(view));
  }

  protected openFilters(field: SessionField | null): void {
    this.sheet().open(field);
  }
}
