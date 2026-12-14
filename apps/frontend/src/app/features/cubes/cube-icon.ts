import { Component, computed, input } from '@angular/core';
import { Cube } from './cube';

// A cube's 9-square icon: its own pattern, else its front face in its colours or the theme's.
@Component({
  selector: 'app-cube-icon',
  template: `
    @for (square of squares(); track $index) {
      <span class="cube-icon__square" [style.background]="square"></span>
    }
  `,
  styles: `
    :host {
      display: grid;
      flex-shrink: 0;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 2px;
      width: var(--cube-icon-size, 26px);
      padding: 3px;
      border-radius: 6px;
      background: var(--color-cube-body);
      box-sizing: border-box;
    }

    .cube-icon__square {
      aspect-ratio: 1;
      border-radius: 1.5px;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class CubeIcon {
  readonly cube = input.required<Cube>();

  protected readonly squares = computed(() => {
    const cube = this.cube();

    return cube.icon ?? Array<string>(9).fill(cube.colours?.F ?? 'var(--sticker-green)');
  });
}
