import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { CaseNotesService } from '../../shared/training/case-notes.service';
import { DrillsService } from '../../shared/training/drills.service';
import { PATH_STEPS, STORIES, Story } from './path-steps';

// Learning to solve a cube, or already solving and gaining time.
export type PathKind = 'beginner' | 'solver';

const KIND_KEY = 'path-kind';
const STEP_KEY = 'path-step';
const PAGE_KEY = 'path-page';

// Where a beginner is, kept on this device. What they learnt is kept with the trainer's cases.
@Injectable({ providedIn: 'root' })
export class PathService {
  private readonly drills = inject(DrillsService);
  private readonly notes = inject(CaseNotesService);

  readonly kind = signal<PathKind | null>(storedKind());
  // The step of the cube in hand, not of what is learnt: a cube can go back to an earlier one.
  readonly stepIndex = signal(storedStep());
  readonly step = computed(() => PATH_STEPS.at(this.stepIndex()) ?? null);
  readonly pageIndex = signal(storedPage(this.step()?.pages.length ?? 0));
  readonly atStart = computed(() => this.stepIndex() === 0 && this.pageIndex() === 0);
  // The story to tell again today.
  readonly dueStory = computed(
    () => STORIES.find((story) => this.drills.progressOf(story.caseId).due) ?? null,
  );

  constructor() {
    effect(() => {
      const kind = this.kind();
      if (kind === null) {
        localStorage.removeItem(KIND_KEY);
      } else {
        localStorage.setItem(KIND_KEY, kind);
      }
    });
    effect(() => {
      localStorage.setItem(STEP_KEY, String(this.stepIndex()));
      localStorage.setItem(PAGE_KEY, String(this.pageIndex()));
    });
  }

  async load(): Promise<void> {
    await Promise.all([this.drills.load(), this.notes.load()]);
  }

  learnt(story: Story): boolean {
    return this.drills.progressOf(story.caseId).state !== 'new';
  }

  // One past the last step: the cube is solved.
  goTo(index: number): void {
    this.stepIndex.set(Math.min(index, PATH_STEPS.length));
    this.pageIndex.set(0);
  }

  forward(): void {
    const pages = this.step()?.pages.length ?? 0;
    if (this.pageIndex() < pages - 1) {
      this.pageIndex.update((page) => page + 1);
    } else {
      this.goTo(this.stepIndex() + 1);
    }
  }

  back(): void {
    if (this.pageIndex() > 0) {
      this.pageIndex.update((page) => page - 1);
    } else if (this.stepIndex() > 0) {
      this.stepIndex.update((step) => step - 1);
      this.pageIndex.set(PATH_STEPS[this.stepIndex()].pages.length - 1);
    }
  }

  // The page that asked for the gesture has nothing more to say.
  passLesson(story: Story): void {
    if (this.step()?.pages[this.pageIndex()]?.lesson === story) {
      this.forward();
    }
  }

  // Told three times without help: it comes back tomorrow, then in three weeks.
  async remember(story: Story): Promise<void> {
    const { state, due } = this.drills.progressOf(story.caseId);
    if (state === 'new') {
      await this.drills.setState([story.caseId], 'learning');
    } else if (due) {
      await this.drills.setState([story.caseId], 'known');
    }
  }

  // The user's own sentences, or null when they kept the app's.
  ownWords({ id }: Story, count: number): string[] | null {
    const lines = this.notes.textOf(noteId(id))?.split('\n');

    return lines?.length === count ? lines : null;
  }

  async rewrite({ id }: Story, lines: readonly string[] | null): Promise<void> {
    await this.notes.write(noteId(id), lines?.join('\n') ?? '');
  }
}

// Beside the note of the case itself, which holds the trainer's hint.
function noteId(story: string): string {
  return `story/${story}`;
}

function storedKind(): PathKind | null {
  const stored = localStorage.getItem(KIND_KEY);

  return stored === 'beginner' || stored === 'solver' ? stored : null;
}

function storedPage(count: number): number {
  const stored = Number(localStorage.getItem(PAGE_KEY));

  return Number.isInteger(stored) && stored >= 0 && stored < count ? stored : 0;
}

function storedStep(): number {
  const stored = Number(localStorage.getItem(STEP_KEY));

  return Number.isInteger(stored) && stored >= 0 && stored <= PATH_STEPS.length ? stored : 0;
}
