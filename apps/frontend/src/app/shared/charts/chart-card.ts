import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// A chart under the question it answers. What narrows it sits beside the question.
@Component({
  selector: 'app-chart-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="chart-card">
      <div class="chart-card__head">
        <h2 class="chart-card__title">{{ heading() }}</h2>
        <ng-content select="[chartControl]" />
      </div>
      @if (text()) {
        <p class="chart-card__text">{{ text() }}</p>
      }
      <div class="chart-card__body"><ng-content /></div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    .chart-card {
      height: 100%;
      box-sizing: border-box;
      padding: 16px;
      border-radius: var(--radius-panel);
      background: var(--color-surface);
    }

    .chart-card__head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
    }

    .chart-card__head:has([chartControl]) + .chart-card__text {
      margin-top: 8px;
    }

    .chart-card__title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
    }

    .chart-card__text {
      margin: 2px 0 0;
      color: var(--color-ink-soft);
      font-variant-numeric: tabular-nums;
    }

    .chart-card__body {
      margin-top: 14px;
    }
  `,
})
export class ChartCard {
  readonly heading = input.required<string>();
  readonly text = input<string>();
}
