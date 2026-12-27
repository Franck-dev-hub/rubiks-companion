import { CdkObserveContent } from '@angular/cdk/observers';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubeIcon } from '../../../shared/cubes/cube-icon';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventIcon } from '../../../shared/cubes/event-icon';
import { TreeLevel } from '../session-tree/session-tree';

const HIDDEN = 'session-path__name--hidden';

// What the timer records into: the cube, the event and the session. Each part opens its level of the tree.
@Component({
  selector: 'app-session-path',
  imports: [CdkObserveContent, CubeIcon, EventIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-path.html',
  styleUrl: './session-path.scss',
})
export class SessionPath {
  protected readonly cubes = inject(CubesService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly opened = output<TreeLevel>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // jsdom has none, and lays nothing out.
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.fit());
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // Hides the longest name first, then the other, until the path fits: its icon or colour stays.
  // Classes are set by hand: each try is measured before the browser paints.
  protected fit(): void {
    const path = this.host.firstElementChild;
    const names = [...this.host.querySelectorAll<HTMLElement>('.session-path__name')];
    names.forEach((name) => name.classList.remove(HIDDEN));
    names.sort((a, b) => b.offsetWidth - a.offsetWidth);
    for (const name of names) {
      if (path === null || path.getBoundingClientRect().width <= this.host.clientWidth) {
        return;
      }
      name.classList.add(HIDDEN);
    }
  }
}
