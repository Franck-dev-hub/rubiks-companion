import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

let nextId = 0;

// The values of a chart as a table, for whoever cannot read the drawing or point at it.
@Component({
  selector: 'app-chart-table',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chart-table.html',
  styleUrl: './chart-table.scss',
})
export class ChartTable {
  readonly columns = input.required<readonly string[]>();
  // The first cell of a row names it.
  readonly rows = input.required<readonly (readonly string[])[]>();

  // Closed at first: open, it would double the page for everyone.
  protected readonly open = signal(false);
  protected readonly id = `chart-table-${nextId++}`;
}
