import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ProgressFilter } from './library';

// Says why a filter leaves nothing, and the way back.
@Component({
  selector: 'app-no-match',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="no-match__text">
      <!-- t(trainer.nothing.known, trainer.nothing.due, trainer.nothing.learning, trainer.nothing.new) -->
      {{ (filter() === 'all' ? 'trainer.noMatch' : 'trainer.nothing.' + filter()) | transloco }}
    </p>
    @if (filter() !== 'all') {
      <button class="no-match__all" type="button" (click)="filter.set('all')">{{ label() }}</button>
    }
  `,
  styleUrl: './no-match.scss',
})
export class NoMatch {
  readonly filter = model.required<ProgressFilter>();
  readonly label = input.required<string>();
}
