import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ChartCard } from '../../../shared/charts/chart-card';
import { ChartPoint, ChartPointer } from '../../../shared/charts/chart-pointer';
import { ChartTip } from '../../../shared/charts/chart-tip';
import { measuredWidth } from '../../../shared/charts/measured-width';
import { formatCentiseconds } from '../../../shared/solves/solve-time';
import { tickLabel } from '../time-curve/curve-geometry';
import { distributionOf } from './bins';

const HEIGHT = 170;
const BASE = HEIGHT - 22;
const LABEL_WIDTH = 44;
// The sides of the card, which the host measures with it.
const PADDING = 32;

// How the times spread: a narrow hill is a regular solver.
@Component({
  selector: 'app-distribution-chart',
  imports: [ChartCard, ChartPointer, ChartTip, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './distribution-chart.html',
  styleUrl: './distribution-chart.scss',
})
export class DistributionChart {
  private readonly hostWidth = measuredWidth();

  // Hundredths of a second.
  readonly times = input.required<readonly number[]>();

  protected readonly height = HEIGHT;
  protected readonly base = BASE;
  protected readonly width = computed(() => this.hostWidth() - PADDING);
  protected readonly distribution = computed(() => distributionOf(this.times()));
  protected readonly bars = computed(() => {
    const bins = this.distribution()?.bins ?? [];
    const most = Math.max(...bins.map(({ count }) => count));
    // A few wide bars would look like blocks.
    const step = Math.min(this.width() / bins.length, 48);
    const every = Math.ceil(LABEL_WIDTH / step);

    return bins.map((bin, index) => {
      const height = (bin.count / most) * (BASE - 8);

      return {
        ...bin,
        x: index * step + 1,
        y: BASE - height,
        width: step - 2,
        height,
        round: Math.min(4, height / 2),
        label: index % every === 0 && index * step + LABEL_WIDTH < this.width(),
      };
    });
  });
  private readonly pointer = signal<ChartPoint | null>(null);
  protected readonly near = computed(() => {
    const [pointer, bars] = [this.pointer(), this.bars()];

    return pointer === null
      ? null
      : (bars.find(({ x, width }) => pointer.x >= x - 1 && pointer.x < x + width + 1) ?? null);
  });
  protected readonly time = formatCentiseconds;
  protected readonly tickLabel = tickLabel;

  protected point(at: ChartPoint | null): void {
    this.pointer.set(at);
  }
}
