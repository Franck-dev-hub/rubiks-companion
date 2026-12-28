import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// The answer in plain words, before any chart.
@Component({
  selector: 'app-stats-headline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="stats-headline__title">{{ heading() }}</h2>
    @if (text()) {
      <p class="stats-headline__text">{{ text() }}</p>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: block;
      padding: 8px 4px 4px;
      font-variant-numeric: tabular-nums;
    }

    .stats-headline__title {
      margin: 0;
      font-size: 26px;
      font-weight: 740;
      font-stretch: 88%;
      line-height: 1.15;
      text-wrap: balance;
    }

    .stats-headline__text {
      margin: 6px 0 0;
      color: var(--color-ink-soft);
    }

    @media (min-width: 56rem) {
      .stats-headline__title {
        font-size: 32px;
      }
    }
  `,
})
export class StatsHeadline {
  readonly heading = input.required<string>();
  readonly text = input<string>();
}
