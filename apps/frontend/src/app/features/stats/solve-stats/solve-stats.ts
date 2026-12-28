import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NOW } from '../../../core/clock';
import { LanguageService } from '../../../core/i18n/language.service';
import { StatsPeriod, isWithin } from '../../../shared/charts/stats-period.service';
import { formatCentiseconds, formatResult } from '../../../shared/solves/solve-time';
import { DistributionChart } from '../distribution/distribution-chart';
import { PracticeCalendar } from '../practice-calendar/practice-calendar';
import { Figure, figureOf, seriesOf, solvedOf, timesOf } from '../series';
import { StatsScope } from '../stats-scope.service';
import { TimeCurve } from '../time-curve/time-curve';
import { timeSince } from './time-since';

// The chosen cube over the chosen period.
@Component({
  selector: 'app-solve-stats',
  imports: [DistributionChart, PracticeCalendar, TimeCurve, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solve-stats.html',
  styleUrl: './solve-stats.scss',
})
export class SolveStats {
  private readonly scope = inject(StatsScope);
  private readonly language = inject(LanguageService).language;
  private readonly transloco = inject(TranslocoService);

  protected readonly range = inject(StatsPeriod).range;
  protected readonly now = inject(NOW)();
  protected readonly formatResult = formatResult;

  protected readonly solved = computed(() => solvedOf(this.scope.newestFirst()));
  protected readonly series = computed(() =>
    (['pb', this.scope.event()?.average ?? 'ao5', 'ao12', 'ao100'] as const).map((kind) =>
      seriesOf(kind, this.solved()),
    ),
  );
  protected readonly figures = computed(() =>
    this.series().map((series) => figureOf(series, this.solved(), this.range())),
  );
  protected readonly count = computed(() =>
    new Intl.NumberFormat(this.language()).format(
      this.solved().filter(({ at }) => isWithin(this.range(), at)).length,
    ),
  );
  protected readonly times = computed(() => timesOf(this.solved(), this.range()));

  // Built here: the template would leave a space before the commas.
  protected since({ kind, best, record }: Figure): string {
    if (record === null) {
      return '';
    }
    const past =
      record.time === best
        ? []
        : [this.transloco.translate('stats.record', { time: formatCentiseconds(record.time) })];
    const facts = [...past, timeSince(record.at, this.now, this.language())].join(', ');

    return kind === 'pb' ? facts : `${facts},`;
  }
}
