import { Component, computed, input } from '@angular/core';
import { Cube } from './cube';
import { fitsShape, regionsOf } from './puzzle-shape';

// A cube's icon: its puzzle's shape, painted by the user, else in the theme's white.
@Component({
  selector: 'app-cube-icon',
  template: `
    <svg class="cube-icon__image" viewBox="-3 -3 38 38" aria-hidden="true">
      <rect x="-3" y="-3" width="38" height="38" rx="7" class="cube-icon__body" />
      @for (area of areas(); track $index) {
        <path [attr.d]="area.path" [style.fill]="area.colour" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      flex-shrink: 0;
      width: var(--cube-icon-size, 28px);
      height: var(--cube-icon-size, 28px);
    }

    .cube-icon__image {
      display: block;
      width: 100%;
      height: 100%;
    }

    .cube-icon__body {
      fill: var(--color-cube-body);
    }
  `,
})
export class CubeIcon {
  readonly cube = input.required<Pick<Cube, 'puzzle' | 'icon'>>();
  // Colours being painted, shown in place of the saved ones.
  readonly paint = input<string[] | null>(null);

  protected readonly areas = computed(() => {
    const cube = this.cube();
    const regions = regionsOf(cube.puzzle);
    const painted = this.paint() ?? cube.icon;

    return regions.map((path, index) => ({
      path,
      colour: fitsShape(cube.puzzle, painted) ? painted[index] : 'var(--sticker-white)',
    }));
  });
}
