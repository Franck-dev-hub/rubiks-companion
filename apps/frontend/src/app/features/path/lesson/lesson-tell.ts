import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

// The sentences alone: the letters are now for the hands to find.
@Component({
  selector: 'app-lesson-tell',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lesson-tell__story">
      <ol class="lesson-tell__lines">
        @for (sentence of sentences(); track $index) {
          <li>{{ sentence }}</li>
        }
      </ol>
    </div>
    <div class="lesson-tell__actions">
      <button class="lesson-tell__next" type="button" (click)="finished.emit()">
        {{ 'path.lesson.alone' | transloco }}
      </button>
      <button class="lesson-tell__quiet" type="button" (click)="helped.emit()">
        {{ 'path.lesson.letters' | transloco }}
      </button>
    </div>
  `,
  styleUrl: './lesson-tell.scss',
})
export class LessonTell {
  readonly sentences = input.required<readonly string[]>();
  readonly finished = output();
  // Back to the letters.
  readonly helped = output();
}
