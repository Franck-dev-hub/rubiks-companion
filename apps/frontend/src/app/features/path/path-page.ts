import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideRoute } from '@lucide/angular';
import { SoonPage } from '../../shared/soon-page/soon-page';

@Component({
  selector: 'app-path-page',
  imports: [SoonPage, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-soon-page [title]="'path.title' | transloco" [icon]="icon" />`,
})
export class PathPage {
  protected readonly icon = LucideRoute;
}
