import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { ChartCard } from '../../../shared/charts/chart-card';
import { ChartTable } from '../../../shared/charts/chart-table';
import { ChartPoint, ChartPointer } from '../../../shared/charts/chart-pointer';
import { ChartTip } from '../../../shared/charts/chart-tip';
import { measuredWidth } from '../../../shared/charts/measured-width';
import { StatsPeriod, isWithin } from '../../../shared/charts/stats-period.service';
import { levelsOf, midnight, practiceDays } from '../../../shared/solves/practice-days';
import { SolvesService } from '../../../shared/solves/solves.service';
import { StatsScope } from '../stats-scope.service';

const MONTH_DAYS = 30;
const CELL = 24;
const LEFT = 20;
const MOST_WEEKS = 53;
// The sides of the card, which the host measures with it.
const PADDING = 32;

// Each day's practice, solves and drills, every cube together: a drill belongs to none.
@Component({
  selector: 'app-practice-calendar',
  imports: [ChartCard, ChartPointer, ChartTable, ChartTip, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './practice-calendar.html',
  styleUrl: './practice-calendar.scss',
})
export class PracticeCalendar {
  private readonly solves = inject(SolvesService);
  private readonly drills = inject(StatsScope).drills;
  private readonly range = inject(StatsPeriod).range;
  private readonly language = inject(LanguageService).language;
  private readonly transloco = inject(TranslocoService);
  private readonly hostWidth = measuredWidth();

  readonly now = input.required<number>();

  // The last day of the dates chosen, so that an old period can be seen.
  private readonly end = computed(() => Math.min(this.now(), this.range().until - 1));

  protected readonly cell = CELL;
  protected readonly left = LEFT;
  protected readonly height = CELL * 7 + 22;
  protected readonly width = computed(() => this.hostWidth() - PADDING);
  // As many weeks as fit, the last column being the one of the end. Weeks start on Monday.
  private readonly shown = computed(() => {
    const weeks = Math.min(MOST_WEEKS, Math.floor((this.width() - LEFT) / CELL));

    return (weeks - 1) * 7 + ((new Date(this.end()).getDay() + 6) % 7) + 1;
  });
  private readonly days = computed(() =>
    practiceDays(
      this.solves.live().map(({ createdAt }) => createdAt),
      this.drills().map(({ createdAt }) => createdAt),
      this.end(),
      Math.max(MONTH_DAYS, this.shown()),
    ),
  );
  protected readonly cells = computed(() => {
    const days = this.days().slice(-this.shown());
    const levels = levelsOf(days);

    return days.map((day, index) => ({
      ...day,
      level: levels[index],
      // The period may start or stop in the middle of a day.
      outside:
        !isWithin(this.range(), day.start) && !isWithin(this.range(), midnight(day.start, -1) - 1),
      x: LEFT + Math.floor(index / 7) * CELL,
      y: (index % 7) * CELL,
    }));
  });
  protected readonly practised = computed(
    () =>
      this.days()
        .slice(-MONTH_DAYS)
        .filter(({ solves, drills }) => solves + drills > 0).length,
  );
  protected readonly weekdays = computed(() =>
    this.cells()
      .slice(0, 7)
      .filter((_, index) => index % 2 === 0 && index < 6)
      .map(({ start, y }) => ({ y, name: this.format(start, { weekday: 'narrow' }) })),
  );
  // Above the first week that starts in the month.
  protected readonly months = computed(() => {
    const mondays = this.cells().filter((_, index) => index % 7 === 0);
    const month = (at: number): number => new Date(at).getMonth();

    return mondays
      .filter(
        ({ start, x }, index) =>
          index > 0 &&
          month(start) !== month(mondays[index - 1].start) &&
          x + CELL * 1.5 < this.width(),
      )
      .map(({ start, x }) => ({ x, name: this.format(start, this.monthFormat()) }));
  });
  private readonly monthFormat = computed<Intl.DateTimeFormatOptions>(() =>
    new Date(this.end()).getFullYear() === new Date(this.now()).getFullYear()
      ? { month: 'short' }
      : { month: 'short', year: '2-digit' },
  );
  private readonly pointer = signal<ChartPoint | null>(null);
  protected readonly near = computed(() => {
    const at = this.pointer();

    return at === null
      ? null
      : (this.cells().find(
          ({ x, y }) => at.x >= x && at.x < x + CELL && at.y >= y && at.y < y + CELL,
        ) ?? null);
  });
  protected readonly monthDays = MONTH_DAYS;
  // The days practised, as the drawing shows them: those without practice are counted by its text.
  protected readonly table = computed(() => {
    return {
      columns: [
        this.transloco.translate('stats.table.date'),
        this.transloco.translate('stats.table.solves'),
        this.transloco.translate('stats.table.drills'),
      ],
      rows: this.cells()
        .filter(({ outside, solves, drills }) => !outside && solves + drills > 0)
        .map(({ start, solves, drills }) => [this.date(start), String(solves), String(drills)]),
    };
  });

  protected point(at: ChartPoint | null): void {
    this.pointer.set(at);
  }

  protected date(at: number): string {
    return this.format(at, { weekday: 'short', day: 'numeric', month: 'short' });
  }

  private format(at: number, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.language(), options).format(at);
  }
}
