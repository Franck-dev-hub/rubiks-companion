import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DrillsService } from '../../../shared/training/drills.service';
import { PathStill } from '../path-still';
import { Story } from '../path-steps';

@Component({
  selector: 'app-lesson-learnt',
  imports: [PathStill, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lesson-learnt__middle">
      <app-path-still class="lesson-learnt__cube" [scene]="story()" />
      <h1 class="lesson-learnt__title">{{ 'path.learnt.title' | transloco }}</h1>
      <p class="lesson-learnt__text">
        {{ (known() ? 'path.learnt.later' : 'path.learnt.tomorrow') | transloco }}
      </p>
    </div>
    <div class="lesson-learnt__actions">
      <button class="lesson-learnt__next" type="button" (click)="finished.emit()">
        {{ 'path.learnt.continue' | transloco }}
      </button>
    </div>
  `,
  styleUrl: './lesson-learnt.scss',
})
export class LessonLearnt {
  private readonly drills = inject(DrillsService);

  readonly story = input.required<Story>();
  readonly finished = output();

  protected readonly known = computed(
    () => this.drills.progressOf(this.story().caseId).state === 'known',
  );
}
