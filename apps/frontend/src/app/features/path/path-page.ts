import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconRoute } from '@tabler/icons-angular';
import { SoonPage } from '../../shared/soon-page/soon-page';

@Component({
  selector: 'app-path-page',
  imports: [SoonPage, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-soon-page
    link="/trainer"
    [title]="'path.title' | transloco"
    [icon]="icon"
    [text]="'path.soon' | transloco"
    [linkText]="'path.link' | transloco"
  />`,
})
export class PathPage {
  protected readonly icon = IconRoute;
}
