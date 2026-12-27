import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideChartLine } from '@lucide/angular';
import { SoonPage } from '../../shared/soon-page/soon-page';

@Component({
  selector: 'app-stats-page',
  imports: [SoonPage, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-soon-page [title]="'stats.title' | transloco" [icon]="icon" />`,
})
export class StatsPage {
  protected readonly icon = LucideChartLine;
}
