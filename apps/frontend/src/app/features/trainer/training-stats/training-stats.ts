import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { NOW } from '../../../core/clock';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { ChartCard } from '../../../shared/charts/chart-card';
import { StatsHeadline } from '../../../shared/charts/stats-headline';
import { StatsPeriod, isWithin } from '../../../shared/charts/stats-period.service';
import { CaseNames } from '../case-names.service';
import { CasePicture } from '../case-picture';
import { TARGET_DRILLS } from '../../../shared/training/leitner';
import { time } from '../session-end';
import { CaseTimesChart } from './case-times-chart';
import { TrainingScope } from './training-scope.service';
import { slowestCases, trainingSteps } from './training-progress';

const SLOWEST = 5;

// Where the time goes in a set: seeing the case, or doing it.
@Component({
  selector: 'app-training-stats',
  imports: [
    AppLinkPipe,
    CasePicture,
    CaseTimesChart,
    ChartCard,
    RouterLink,
    StatsHeadline,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './training-stats.html',
  styleUrl: './training-stats.scss',
})
export class TrainingStats {
  private readonly now = inject(NOW)();
  private readonly range = inject(StatsPeriod).range;
  private readonly scope = inject(TrainingScope);
  protected readonly loaded = signal(false);

  protected readonly set = this.scope.set;

  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly time = time;
  protected readonly latest = TARGET_DRILLS;

  private readonly drills = computed(() => {
    const ids = new Set(this.set()?.cases.map(({ id }) => id));

    return this.scope
      .timed()
      .filter(({ caseId, createdAt }) => ids.has(caseId) && isWithin(this.range(), createdAt));
  });
  protected readonly end = computed(() => Math.min(this.now, this.range().until - 1));
  protected readonly steps = computed(() => trainingSteps(this.drills(), this.end()));
  protected readonly slowest = computed(() => {
    const cases = this.set()?.cases ?? [];
    const slowest = slowestCases(this.drills(), SLOWEST);

    return slowest.map((times) => ({
      ...times,
      trainerCase: cases.find(({ id }) => id === times.caseId)!,
      share: (ms: number) => (ms / slowest[0].totalMs) * 100,
    }));
  });
  protected readonly slowestIds = computed(() =>
    this.slowest()
      .map(({ caseId }) => caseId)
      .join(','),
  );
  // A cross is planned, not recognised.
  protected readonly firstLabel = computed(() =>
    this.set()?.id === 'cross' ? 'trainer.cross.planning' : 'trainer.recognition',
  );

  constructor() {
    void this.scope.load().then(() => this.loaded.set(true));
  }
}
