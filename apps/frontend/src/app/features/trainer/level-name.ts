import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Level } from '../../shared/training/algorithm-sets';
import { SetLevel } from './set-level';

// A name with its level on the same line, after its number when it is a step of a method.
@Component({
  selector: 'app-level-name',
  imports: [SetLevel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="level-name">{{ step() === null ? '' : step() + '. ' }}{{ name() }}</span>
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
  readonly step = input<number | null>(null);
  readonly level = input.required<Level>();
}
