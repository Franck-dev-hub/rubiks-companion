import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Level } from './algorithm-sets';
import { SetLevel } from './set-level';

// A name with its level on the same line.
@Component({
  selector: 'app-level-name',
  imports: [SetLevel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="level-name">{{ name() }}</span>
    <app-set-level class="level-name__dots" [level]="level()" />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      /* The dots line up at the right, one under the other. */
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      min-width: 0;
    }

    .level-name {
      min-width: 0;
      line-height: 1.2;
    }

    .level-name__dots {
      flex: none;
    }
  `,
})
export class LevelName {
  readonly name = input.required<string>();
  readonly level = input.required<Level>();
}
