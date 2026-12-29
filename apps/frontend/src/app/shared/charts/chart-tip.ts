import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// The value under the pointer, above the chart. Moved back by its place on it, so it never leaves the sides.
@Component({
  selector: 'app-chart-tip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'chart-tip',
    'aria-hidden': 'true',
    '[style.left.px]': 'x()',
    '[style.transform]': "'translateX(' + (-100 * x()) / width() + '%)'",
  },
  template: `<ng-content />`,
  styles: `
    :host {
      position: absolute;
      z-index: 2;
      bottom: calc(100% + 4px);
      padding: 6px 10px;
      border-radius: var(--radius-inner);
      background: var(--color-ink);
      color: var(--color-surface);
      font-size: 13px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
    }
  `,
})
export class ChartTip {
  readonly x = input.required<number>();
  readonly width = input.required<number>();
}
