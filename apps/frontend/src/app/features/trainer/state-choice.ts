import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LearningState } from '../../core/case-state';
import { LearningMark } from './learning-mark';

export const LEARNING_STATES: readonly LearningState[] = ['known', 'learning', 'new'];

// The three states a user can give a case by hand.
@Component({
  selector: 'app-state-choice',
  imports: [LearningMark, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="state-choice" role="group" [attr.aria-label]="'trainer.states.mark' | transloco">
      @for (state of states; track state) {
        <button
          class="state-choice__option"
          type="button"
          [class.state-choice__option--on]="current() === state"
          [attr.aria-pressed]="current() === null ? null : current() === state"
          [disabled]="disabled()"
          (click)="chosen.emit(state)"
        >
          <app-learning-mark [state]="state" />
          {{ 'trainer.stateName.' + state | transloco }}
        </button>
      }
    </div>
  `,
  styleUrl: './state-choice.scss',
})
export class StateChoice {
  // Null when several cases are chosen: they may differ.
  readonly current = input<LearningState | null>(null);
  readonly disabled = input(false);
  readonly chosen = output<LearningState>();

  protected readonly states = LEARNING_STATES;
}
