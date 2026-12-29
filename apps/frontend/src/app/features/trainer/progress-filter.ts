import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconHistory, IconLayoutGrid } from '@tabler/icons-angular';
import { LearningState } from '../../core/case-state';
import { Thumb } from '../../shared/thumb/thumb';
import { Icon } from '../../shared/ui/icon/icon';
import { LearningMark } from './learning-mark';
import { FilterCounts, PROGRESS_FILTERS, ProgressFilter as Filter } from './library';

@Component({
  selector: 'app-progress-filter',
  imports: [Icon, LearningMark, Thumb, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="progress-filter"
      appThumb
      role="group"
      [attr.aria-label]="'trainer.filters' | transloco"
    >
      @for (each of filters; track each.filter) {
        @let name = 'trainer.filter.' + each.filter | transloco;
        <button
          class="progress-filter__option"
          type="button"
          [class.progress-filter__option--on]="value() === each.filter"
          [attr.aria-pressed]="value() === each.filter"
          [title]="name"
          (click)="value.set(each.filter)"
        >
          <span class="progress-filter__head">
            @if (each.icon) {
              <app-icon
                class="progress-filter__icon"
                [class.progress-filter__icon--due]="each.filter === 'due'"
                [icon]="each.icon"
              />
            } @else {
              <app-learning-mark class="progress-filter__mark" [state]="each.state" />
            }
            <span class="progress-filter__name">{{ name }}</span>
          </span>
          <span class="progress-filter__count">{{ counts()[each.filter] }}</span>
        </button>
      }
    </div>
  `,
  styleUrl: './progress-filter.scss',
})
export class ProgressFilter {
  readonly value = model.required<Filter>();
  readonly counts = input.required<FilterCounts>();

  // A state wears the mark its cases wear.
  protected readonly filters = PROGRESS_FILTERS.map((filter) => ({
    filter,
    icon: filter === 'all' ? IconLayoutGrid : filter === 'due' ? IconHistory : null,
    state: filter as LearningState,
  }));
}
