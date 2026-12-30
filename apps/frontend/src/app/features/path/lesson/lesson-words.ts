import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconX } from '@tabler/icons-angular';
import { Icon } from '../../../shared/ui/icon/icon';

// Longer, a sentence no longer fits beside the cube of a phone.
const MAX_LENGTH = 60;

// The story in the user's own words: they stay on this device, and in its backup.
@Component({
  selector: 'app-lesson-words',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="lesson-words__bar">
      <button
        class="lesson-words__close"
        type="button"
        [attr.aria-label]="'path.rewrite.close' | transloco"
        (click)="closed.emit()"
      >
        <app-icon class="lesson-words__icon" [icon]="closeIcon" />
      </button>
    </div>
    <h1 class="lesson-words__title">{{ 'path.rewrite.title' | transloco }}</h1>
    <p class="lesson-words__advice">{{ 'path.rewrite.advice' | transloco }}</p>
    <form class="lesson-words__form" (submit)="save($event)">
      @for (row of rows(); track $index) {
        <label class="lesson-words__row">
          <span class="lesson-words__letter">{{ row }}</span>
          <input
            class="lesson-words__field"
            type="text"
            autocomplete="off"
            [maxLength]="maxLength"
            [placeholder]="original()[$index]"
            [value]="draft()[$index]"
            (input)="write($index, $event)"
          />
        </label>
      }
      <div class="lesson-words__actions">
        <button class="lesson-words__save" type="submit">
          {{ 'path.rewrite.save' | transloco }}
        </button>
        <button class="lesson-words__quiet" type="button" (click)="saved.emit(null)">
          {{ 'path.rewrite.reset' | transloco }}
        </button>
      </div>
    </form>
  `,
  styleUrl: './lesson-words.scss',
})
export class LessonWords {
  readonly moves = input.required<readonly string[]>();
  readonly lines = input.required<readonly string[]>();
  // The app's sentences: a field left empty takes its own back.
  readonly original = input.required<readonly string[]>();
  // Null to forget the user's words.
  readonly saved = output<readonly string[] | null>();
  readonly closed = output();

  protected readonly closeIcon = IconX;
  protected readonly maxLength = MAX_LENGTH;
  // A sequence done twice is written once.
  protected readonly rows = computed(() => this.moves().slice(0, this.original().length));
  protected readonly draft = linkedSignal<readonly string[]>(() => this.lines());

  protected write(index: number, event: Event): void {
    const { value } = event.target as HTMLInputElement;
    this.draft.update((lines) => lines.map((line, each) => (each === index ? value : line)));
  }

  protected save(event: Event): void {
    event.preventDefault();
    const original = this.original();
    const lines = this.draft().map((line, index) => line.trim() || original[index]);
    this.saved.emit(lines.every((line, index) => line === original[index]) ? null : lines);
  }
}
