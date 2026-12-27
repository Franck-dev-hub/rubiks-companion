import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideArrowDown, LucideArrowLeft, LucideArrowRight, LucideArrowUp } from '@lucide/angular';
import { Icon } from '../ui/icon/icon';
import { CubeTurntable } from './cube-turntable';

// The four arrows around a cube in 3D, as in a CAD tool. Their parent is positioned: they sit on its edges.
@Component({
  selector: 'app-cube-arrows',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (view of views; track view.key) {
      @let name = 'cubeView.' + view.key | transloco;
      <button
        class="cube-arrows__arrow cube-arrows__arrow--{{ view.key }}"
        type="button"
        [attr.aria-label]="name"
        [title]="name"
        (click)="turntable().quarterTurn(view.axis, view.quarters)"
      >
        <app-icon class="cube-arrows__icon" [icon]="view.icon" />
      </button>
    }
    <!-- Keys built at run time, for the key check. -->
    <!-- t(cubeView.left, cubeView.right, cubeView.up, cubeView.down) -->
  `,
  styleUrl: './cube-arrows.scss',
})
export class CubeArrows {
  readonly turntable = input.required<CubeTurntable>();

  // Each a quarter turn of the whole cube, as seen from the user.
  protected readonly views = [
    { key: 'left', icon: LucideArrowLeft, axis: 'y', quarters: -1 },
    { key: 'right', icon: LucideArrowRight, axis: 'y', quarters: 1 },
    { key: 'up', icon: LucideArrowUp, axis: 'x', quarters: -1 },
    { key: 'down', icon: LucideArrowDown, axis: 'x', quarters: 1 },
  ] as const;
}
