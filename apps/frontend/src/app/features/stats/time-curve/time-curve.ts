import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { formatDates } from '../../../shared/charts/date-range';
import { LanguageService } from '../../../core/i18n/language.service';
import { ChartCard } from '../../../shared/charts/chart-card';
import { ChartTable } from '../../../shared/charts/chart-table';
import { ChartPoint, ChartPointer } from '../../../shared/charts/chart-pointer';
import { ChartTip } from '../../../shared/charts/chart-tip';
import { measuredWidth } from '../../../shared/charts/measured-width';
import { DAY, StatsPeriod } from '../../../shared/charts/stats-period.service';
import { midnight } from '../../../shared/solves/practice-days';
import { formatCentiseconds, formatResult } from '../../../shared/solves/solve-time';
import { Series, SeriesKind, Solved } from '../series';
import { HEIGHT, curveOf, tickLabel } from './curve-geometry';
import { curveRows } from './curve-table';

// The sides of the card, which the host measures with it.
const PADDING = 32;

type Shown = SeriesKind | 'solve';

// Every solve over time, the averages through them and the records. The key hides what is in the way.
@Component({
  selector: 'app-time-curve',
  imports: [ChartCard, ChartPointer, ChartTable, ChartTip, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './time-curve.html',
  styleUrl: './time-curve.scss',
})
export class TimeCurve {
  private readonly language = inject(LanguageService).language;
  private readonly transloco = inject(TranslocoService);
  private readonly stats = inject(StatsPeriod);
  private readonly hostWidth = measuredWidth();

  // Oldest first, before the period too: an average needs the solves before it.
  readonly solved = input.required<readonly Solved[]>();
  readonly series = input.required<readonly Series[]>();
  readonly now = input.required<number>();

  protected readonly height = HEIGHT;
  protected readonly width = computed(() => this.hostWidth() - PADDING);
  protected readonly curve = computed(() =>
    curveOf(
      this.solved(),
      this.series(),
      this.stats.range(),
      this.width(),
      this.stats.runsToNow() ? this.now() : null,
    ),
  );
  // The days really drawn, whatever the period is called.
  protected readonly dates = computed(() => {
    const curve = this.curve();

    if (curve === null) {
      return undefined;
    }

    return formatDates(
      curve.start,
      curve.end,
      this.language(),
      this.transloco.translate('stats.curve.until'),
    );
  });
  private readonly hidden = signal<ReadonlySet<Shown>>(new Set());
  protected readonly lines = computed(() =>
    (this.curve()?.lines ?? []).filter(({ kind }) => !this.hidden().has(kind)),
  );
  protected readonly lastBest = computed(
    () =>
      this.lines()
        .find(({ kind }) => kind === 'pb')
        ?.records.at(-1) ?? null,
  );
  // The averages the key shows, which the tip and the table give.
  private readonly averages = computed(() =>
    this.series().filter(({ kind }) => kind !== 'pb' && !this.hidden().has(kind)),
  );
  private readonly pointer = signal<ChartPoint | null>(null);
  protected readonly near = computed(() => {
    const [pointer, curve] = [this.pointer(), this.curve()];
    if (pointer === null || curve === null) {
      return null;
    }
    const point = curve.points.reduce((a, b) =>
      Math.abs(b.x - pointer.x) < Math.abs(a.x - pointer.x) ? b : a,
    );
    const averages = this.averages()
      .map(({ kind, values }) => ({ kind, value: values[point.index] }))
      .filter(({ value }) => value !== null)
      .map(({ kind, value }) => `${kind} ${formatResult(value)}`);

    return { ...point, averages: averages.join(', ') };
  });
  protected readonly table = computed(() => {
    const averages = this.averages();
    const day = new Intl.DateTimeFormat(this.language(), { dateStyle: 'medium' });

    return {
      columns: [
        this.transloco.translate('stats.table.date'),
        this.transloco.translate('stats.table.solves'),
        this.transloco.translate('stats.table.best'),
        ...averages.map(({ kind }) => kind),
      ],
      rows: curveRows(this.solved(), averages, this.stats.range()).map((row) => [
        day.format(row.day),
        String(row.count),
        formatResult(row.best),
        ...row.averages.map(formatResult),
      ]),
    };
  });
  protected readonly time = formatCentiseconds;
  protected readonly tickLabel = tickLabel;

  protected point(at: ChartPoint | null): void {
    this.pointer.set(at);
  }

  protected isShown(kind: Shown): boolean {
    return !this.hidden().has(kind);
  }

  protected toggle(kind: Shown): void {
    const hidden = new Set(this.hidden());
    if (!hidden.delete(kind)) {
      hidden.add(kind);
    }
    this.hidden.set(hidden);
  }

  protected date(at: number): string {
    const { start, end } = this.curve()!;
    const range = end - start;
    // Without it, January two years ago would read as this one.
    const thisYear = new Date(start).getFullYear() === new Date(this.now()).getFullYear();
    const options: Intl.DateTimeFormatOptions =
      range > 365 * DAY
        ? { month: 'short', year: 'numeric' }
        : range > 2 * DAY
          ? { day: 'numeric', month: 'short', year: thisYear ? undefined : 'numeric' }
          : { weekday: 'short', hour: 'numeric', minute: '2-digit' };

    return new Intl.DateTimeFormat(this.language(), options).format(at);
  }

  protected isToday(at: number): boolean {
    return midnight(at) === midnight(this.now());
  }

  protected fullDate(at: number): string {
    return new Intl.DateTimeFormat(this.language(), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(at);
  }
}
