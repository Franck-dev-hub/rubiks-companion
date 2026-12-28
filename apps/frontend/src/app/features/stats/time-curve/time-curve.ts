import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { formatDates } from '../../../shared/charts/date-range';
import { LanguageService } from '../../../core/i18n/language.service';
import { ChartCard } from '../../../shared/charts/chart-card';
import { ChartPoint, ChartPointer } from '../../../shared/charts/chart-pointer';
import { ChartTip } from '../../../shared/charts/chart-tip';
import { measuredWidth } from '../../../shared/charts/measured-width';
import { DAY, StatsPeriod } from '../../../shared/charts/stats-period.service';
import { midnight } from '../../../shared/solves/practice-days';
import { formatCentiseconds, formatResult } from '../../../shared/solves/solve-time';
import { Series, SeriesKind, Solved } from '../series';
import { HEIGHT, curveOf, tickLabel } from './curve-geometry';

// The sides of the card, which the host measures with it.
const PADDING = 32;

type Shown = SeriesKind | 'solve';

// Every solve over time, the averages through them and the records. The key hides what is in the way.
@Component({
  selector: 'app-time-curve',
  imports: [ChartCard, ChartPointer, ChartTip, TranslocoPipe],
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
  private readonly pointer = signal<ChartPoint | null>(null);
  protected readonly near = computed(() => {
    const [pointer, curve] = [this.pointer(), this.curve()];
    if (pointer === null || curve === null) {
      return null;
    }
    const point = curve.points.reduce((a, b) =>
      Math.abs(b.x - pointer.x) < Math.abs(a.x - pointer.x) ? b : a,
    );
    const averages = this.series()
      .filter(({ kind }) => kind !== 'pb' && !this.hidden().has(kind))
      .map(({ kind, values }) => ({ kind, value: values[point.index] }))
      .filter(({ value }) => value !== null)
      .map(({ kind, value }) => `${kind} ${formatResult(value)}`);

    return { ...point, averages: averages.join(', ') };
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
