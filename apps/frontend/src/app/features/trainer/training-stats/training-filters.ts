import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PeriodFields } from '../../../shared/charts/period-fields';
import { PeriodFilter } from '../../../shared/charts/period-filter';
import { PeriodName } from '../../../shared/charts/period-name.service';
import { StatsPeriod, isWithin } from '../../../shared/charts/stats-period.service';
import { TrainerPath } from '../trainer-path';
import { TrainingScope } from './training-scope.service';

// The set and the period the training stats are about.
@Component({
  selector: 'app-training-filters',
  imports: [PeriodFields, PeriodFilter, TrainerPath, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './training-filters.html',
  styleUrl: './training-filters.scss',
})
export class TrainingFilters {
  private readonly range = inject(StatsPeriod).range;
  protected readonly scope = inject(TrainingScope);
  protected readonly periodName = inject(PeriodName).text;
  protected readonly count = computed(() => {
    const cases = new Set(this.scope.set()?.cases.map(({ id }) => id));

    return this.scope
      .timed()
      .filter(
        ({ caseId, createdAt, failed }) =>
          !failed && cases.has(caseId) && isWithin(this.range(), createdAt),
      ).length;
  });
}
