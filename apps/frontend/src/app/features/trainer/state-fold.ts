import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconChevronDown } from '@tabler/icons-angular';
import { LearningState } from '../../core/case-state';
import { Icon } from '../../shared/ui/icon/icon';
import { LearningMark } from './learning-mark';
import { StateChoice } from './state-choice';

// A case's state, folded: the app moves it by itself, changing it by hand is the exception.
@Component({
  selector: 'app-state-fold',
  imports: [Icon, LearningMark, StateChoice, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <details #fold class="state-fold">
      <summary class="state-fold__head">
        <app-learning-mark [state]="state()" />
        {{ 'trainer.stateName.' + state() | transloco }}
        <span class="state-fold__action">{{ 'trainer.states.change' | transloco }}</span>
        <app-icon class="state-fold__icon" [icon]="chevron" />
      </summary>
      <app-state-choice
        class="state-fold__choice"
        [current]="state()"
        (chosen)="fold.open = false; chosen.emit($event)"
      />
    </details>
  `,
  styleUrl: './state-fold.scss',
})
export class StateFold {
  readonly state = input.required<LearningState>();
  readonly chosen = output<LearningState>();

  protected readonly chevron = IconChevronDown;
}
