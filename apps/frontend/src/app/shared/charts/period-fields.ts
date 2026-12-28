import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NOW } from '../../core/clock';
import { PERIODS, StatsPeriod, dayOf } from './stats-period.service';

// The usual periods, and the two dates they stand for: changing one gives a period of one's own.
@Component({
  selector: 'app-period-fields',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './period-fields.html',
  styleUrl: './period-fields.scss',
})
export class PeriodFields {
  private readonly now = inject(NOW);
  protected readonly stats = inject(StatsPeriod);

  // The first and the last thing done.
  readonly oldest = input<number | null>(null);
  readonly newest = input<number | null>(null);
  readonly picked = output();

  protected readonly periods = PERIODS;
  protected readonly sides = ['from', 'to'] as const;
  protected readonly days = computed(() => {
    const now = this.now();
    if (this.stats.period() === 'dates') {
      return { from: this.stats.from(), to: this.stats.to() };
    }

    return this.stats.runsToNow()
      ? { from: dayOf(this.stats.range().since), to: dayOf(now) }
      : { from: dayOf(this.oldest() ?? now), to: dayOf(this.newest() ?? now) };
  });

  protected pick(period: string): void {
    this.stats.period.set(period);
    this.picked.emit();
  }

  protected change(side: 'from' | 'to', event: Event): void {
    const days = { ...this.days(), [side]: (event.target as HTMLInputElement).value };
    this.stats.showDates(days.from, days.to);
  }
}
