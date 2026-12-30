import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconChevronLeft } from '@tabler/icons-angular';
import { Icon } from '../../../shared/ui/icon/icon';
import { PathCube } from '../path-cube';
import { Story } from '../path-steps';

// The story move by move: one sentence at a time to watch, all of them with their letters to follow.
@Component({
  selector: 'app-lesson-moves',
  imports: [Icon, PathCube, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.lesson-moves--letters]': 'letters()' },
  templateUrl: './lesson-moves.html',
  styleUrl: './lesson-moves.scss',
})
export class LessonMoves {
  readonly story = input.required<Story>();
  // How the cube is before the first move.
  readonly start = input.required<string>();
  readonly sentences = input.required<readonly string[]>();
  readonly letters = input(false);
  readonly finished = output();

  protected readonly backIcon = IconChevronLeft;
  protected readonly step = signal(0);
  protected readonly ended = computed(() => this.step() === this.story().moves.length);
  protected readonly rows = computed(() =>
    this.story().moves.map((move, index) => ({ move, sentence: this.sentences()[index] })),
  );
  protected readonly sentence = computed(() =>
    this.step() === 0 ? this.start() : this.sentences()[this.step() - 1],
  );
  protected readonly chapter = computed(() =>
    this.step() === 0
      ? 'start'
      : (this.story()
          .chapters.filter(([from]) => from <= this.step())
          .at(-1)?.[1] ?? null),
  );

  protected go(step: number): void {
    this.step.set(Math.max(0, step));
  }
}
