import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NOW } from '../../../core/clock';
import { LanguageService } from '../../../core/i18n/language.service';
import { ChartPoint, ChartPointer } from '../../../shared/charts/chart-pointer';
import { ChartTip } from '../../../shared/charts/chart-tip';
import { measuredWidth } from '../../../shared/charts/measured-width';
import { smoothPath } from '../../../shared/charts/smooth-line';
import { midnight } from '../../../shared/solves/practice-days';
import { time } from '../session-end';
import { TrainingStep } from './training-progress';

const HEIGHT = 210;
const TOP = 8;
const BOTTOM = 184;
const LEFT = 30;
// Room for the last times, written after the lines.
const RIGHT = 44;
const STEPS = [500, 1000, 2000, 5000, 10_000, 20_000, 60_000];
// Two labels closer than this would overlap.
const LABEL_GAP = 16;

// The two times of a case, over time.
@Component({
  selector: 'app-case-times-chart',
  imports: [ChartPointer, ChartTip, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './case-times-chart.html',
  styleUrl: './case-times-chart.scss',
})
export class CaseTimesChart {
  private readonly now = inject(NOW)();
  private readonly language = inject(LanguageService).language;

  // What the steps count back from.
  readonly end = input.required<number>();
  readonly steps = input.required<readonly TrainingStep[]>();
  readonly firstLabel = input.required<string>();

  protected readonly time = time;
  protected readonly height = HEIGHT;
  protected readonly bottom = BOTTOM;
  protected readonly left = LEFT;
  protected readonly right = RIGHT;
  protected readonly width = measuredWidth();

  protected readonly chart = computed(() => {
    const steps = this.steps();
    const oldest = steps[0].daysAgo;
    const newest = steps[steps.length - 1].daysAgo;
    const most = Math.max(...steps.flatMap((each) => [each.recognitionMs, each.executionMs]));
    const step = STEPS.find((each) => most / each <= 4) ?? Math.ceil(most / 4);
    const top = Math.ceil(most / step) * step;
    const across = this.width() - LEFT - RIGHT;
    const y = (ms: number): number => TOP + (1 - ms / top) * (BOTTOM - TOP);
    const points = steps.map((each) => ({
      ...each,
      // A single step stands at the end, where its times are written.
      x: LEFT + (oldest === newest ? 1 : (oldest - each.daysAgo) / (oldest - newest)) * across,
      first: y(each.recognitionMs),
      second: y(each.executionMs),
    }));
    const last = points[points.length - 1];
    const apart = Math.max(0, LABEL_GAP - Math.abs(last.first - last.second)) / 2;
    const up = last.first <= last.second ? -apart : apart;

    return {
      points,
      last,
      labels: { first: last.first + 4 + up, second: last.second + 4 - up },
      start: oldest === newest ? null : this.date(oldest),
      end: newest === 0 && this.endsToday() ? null : this.date(newest),
      ticks: Array.from({ length: top / step + 1 }, (_, index) => ({
        text: `${(index * step) / 1000}`,
        y: y(index * step),
      })),
    };
  });
  protected readonly lines = computed(() => {
    const { points } = this.chart();
    const path = (key: 'first' | 'second'): string =>
      smoothPath(points.map((each) => ({ x: each.x, y: each[key] })));

    return { first: path('first'), second: path('second') };
  });
  protected readonly endsToday = computed(() => midnight(this.end()) === midnight(this.now));
  private readonly pointer = signal<ChartPoint | null>(null);
  protected readonly near = computed(() => {
    const at = this.pointer();

    return at === null
      ? null
      : this.chart().points.reduce((a, b) => (Math.abs(b.x - at.x) < Math.abs(a.x - at.x) ? b : a));
  });

  protected point(at: ChartPoint | null): void {
    this.pointer.set(at);
  }

  protected date(daysAgo: number): string {
    const at = midnight(this.end(), daysAgo);
    const thisYear = new Date(at).getFullYear() === new Date(this.now).getFullYear();

    return new Intl.DateTimeFormat(this.language(), {
      day: 'numeric',
      month: 'short',
      year: thisYear ? undefined : 'numeric',
    }).format(at);
  }
}
