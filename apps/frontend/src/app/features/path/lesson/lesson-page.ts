import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconPencil, IconX } from '@tabler/icons-angular';
import { FocusModeService } from '../../../core/focus-mode.service';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { LanguageService } from '../../../core/i18n/language.service';
import { Thumb } from '../../../shared/thumb/thumb';
import { Icon } from '../../../shared/ui/icon/icon';
import { storyOf } from '../path-steps';
import { PathService } from '../path.service';
import { LessonAlone } from './lesson-alone';
import { LessonLearnt } from './lesson-learnt';
import { LessonMoves } from './lesson-moves';
import { LessonTell } from './lesson-tell';
import { LessonWords } from './lesson-words';

const MOMENTS = ['watch', 'follow', 'tell', 'alone'] as const;
type Moment = (typeof MOMENTS)[number];
type View = Moment | 'learnt' | 'words';

// One story, from the picture to the hands: each moment takes one help away.
@Component({
  selector: 'app-lesson-page',
  imports: [
    AppLinkPipe,
    Icon,
    LessonAlone,
    LessonLearnt,
    LessonMoves,
    LessonTell,
    LessonWords,
    RouterLink,
    Thumb,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.scss',
})
export class LessonPage {
  private readonly path = inject(PathService);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly transloco = inject(TranslocoService);

  // From the address. "from" opens another moment than the first.
  readonly storyId = input<string>();
  readonly from = input<string>();

  protected readonly closeIcon = IconX;
  protected readonly pencilIcon = IconPencil;
  protected readonly moments = MOMENTS;
  protected readonly ready = signal(false);
  protected readonly story = computed(() => storyOf(this.storyId()));
  protected readonly view = linkedSignal<View>(() => {
    // Read for its change: a new story starts again.
    this.story();

    return MOMENTS.find((moment) => moment === this.from()) ?? 'watch';
  });
  // The start of the story, then a sentence for each move.
  private readonly appWords = computed(() => {
    this.language.language();
    const story = this.story();

    return story === null
      ? []
      : this.transloco.translate<string>(`path.words.${story.words}`).split('\n');
  });
  protected readonly start = computed(() => this.appWords()[0]);
  protected readonly appLines = computed(() => this.appWords().slice(1));
  protected readonly lines = computed(() => {
    const story = this.story();

    return (story && this.path.ownWords(story, this.appLines().length)) ?? this.appLines();
  });
  // A sequence done twice tells the same sentences twice.
  protected readonly sentences = computed(() => {
    const lines = this.lines();

    return this.story()?.moves.map((_, index) => lines[index % lines.length]) ?? [];
  });

  constructor() {
    const focusMode = inject(FocusModeService);
    focusMode.lesson.set(true);
    inject(DestroyRef).onDestroy(() => focusMode.lesson.set(false));
    void this.path.load().then(() => this.ready.set(true));
  }

  protected async remember(): Promise<void> {
    await this.path.remember(this.story()!);
    this.path.passLesson(this.story()!);
    this.view.set('learnt');
  }

  protected async rewrite(lines: readonly string[] | null): Promise<void> {
    await this.path.rewrite(this.story()!, lines);
    this.view.set('watch');
  }

  protected goOn(): void {
    void this.router.navigate(['/', this.language.language(), 'path', 'beginner'], {
      replaceUrl: true,
    });
  }
}
