import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LearningState } from '../../core/case-state';

// A shape for each state, so it never reads by colour alone.
@Component({
  selector: 'app-learning-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="learning-mark" aria-hidden="true" viewBox="0 0 14 14">
      @switch (state()) {
        @case ('known') {
          <circle cx="7" cy="7" r="6" fill="var(--state-known)" />
          <path
            d="M4 7.2l2 2 4-4.4"
            fill="none"
            stroke="var(--color-surface)"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        }
        @case ('learning') {
          <circle
            cx="7"
            cy="7"
            r="5.6"
            fill="none"
            stroke="var(--state-learning)"
            stroke-width="1.6"
          />
          <path d="M7 1.4a5.6 5.6 0 0 1 0 11.2z" fill="var(--state-learning)" />
        }
        @default {
          <circle
            cx="7"
            cy="7"
            r="5.6"
            fill="none"
            stroke="var(--state-new)"
            stroke-width="1.6"
            stroke-dasharray="2.2 2"
          />
        }
      }
    </svg>
  `,
  styles: `
    .learning-mark {
      flex-shrink: 0;
      width: 14px;
      height: 14px;
    }
  `,
})
export class LearningMark {
  readonly state = input.required<LearningState>();
}
