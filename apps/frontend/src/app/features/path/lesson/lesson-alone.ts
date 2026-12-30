import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconArrowRight, IconCheck } from '@tabler/icons-angular';
import { Icon } from '../../../shared/ui/icon/icon';
import { PathStill } from '../path-still';
import { Story } from '../path-steps';

const TIMES = 3;

// From one picture to the other with no help, three times in a row.
@Component({
  selector: 'app-lesson-alone',
  imports: [Icon, PathStill, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lesson-alone__middle">
      <div class="lesson-alone__cubes">
        <app-path-still class="lesson-alone__cube" [scene]="story()" [start]="true" />
        <app-icon class="lesson-alone__arrow" [icon]="arrowIcon" />
        <app-path-still class="lesson-alone__cube" [scene]="story()" />
      </div>
      <p class="lesson-alone__left" aria-live="polite">
        {{ 'path.lesson.left' | transloco: { count: times - done() } }}
      </p>
      <div class="lesson-alone__marks" aria-hidden="true">
        @for (mark of marks; track mark) {
          <span class="lesson-alone__mark" [class.lesson-alone__mark--on]="mark < done()">
            @if (mark < done()) {
              <app-icon class="lesson-alone__check" [icon]="checkIcon" />
            }
          </span>
        }
      </div>
    </div>
    <div class="lesson-alone__actions">
      <button class="lesson-alone__next" type="button" (click)="succeed()">
        {{ 'path.lesson.success' | transloco }}
      </button>
      <button class="lesson-alone__quiet" type="button" (click)="lost.emit()">
        {{ 'path.lesson.lost' | transloco }}
      </button>
    </div>
  `,
  styleUrl: './lesson-alone.scss',
})
export class LessonAlone {
  readonly story = input.required<Story>();
  readonly finished = output();
  // Back to the sentences: the three times start again.
  readonly lost = output();

  protected readonly arrowIcon = IconArrowRight;
  protected readonly checkIcon = IconCheck;
  protected readonly times = TIMES;
  protected readonly marks = Array.from({ length: TIMES }, (_, index) => index);
  protected readonly done = signal(0);

  protected succeed(): void {
    if (this.done() < TIMES) {
      this.done.update((done) => done + 1);
      if (this.done() === TIMES) {
        this.finished.emit();
      }
    }
  }
}
