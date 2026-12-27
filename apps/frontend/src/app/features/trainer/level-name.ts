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
    <app-set-level [level]="level()" />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .level-name {
      min-width: 0;
      line-height: 1.2;
    }
  `,
})
export class LevelName {
  readonly name = input.required<string>();
  readonly level = input.required<Level>();
}
