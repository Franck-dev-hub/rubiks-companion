import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconFocusCentered, IconPlayerPlay, IconPlayerSkipBack } from '@tabler/icons-angular';
import { Icon } from '../../shared/ui/icon/icon';
import { PagePlayer } from './page-player';
import { PathCube } from './path-cube';
import { TurnPad } from './turn-pad';

// Turned by the user, letter by letter: the cube answers at once.
const FREE_MS = 260;

// The cube of a page, with the letters to try where there are no gestures to follow.
@Component({
  selector: 'app-page-guide',
  imports: [Icon, PathCube, TranslocoPipe, TurnPad],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-guide.html',
  styleUrl: './page-guide.scss',
})
export class PageGuide {
  protected readonly player = inject(PagePlayer);
  protected readonly playIcon = IconPlayerPlay;
  protected readonly rewindIcon = IconPlayerSkipBack;
  protected readonly viewIcon = IconFocusCentered;
  protected readonly freeMs = FREE_MS;
  private readonly cube = viewChild(PathCube);
  private readonly pad = viewChild(TurnPad);

  // A solved cube again, and no letter lit.
  protected restart(): void {
    this.cube()?.restart();
    this.pad()?.clear();
  }
}
