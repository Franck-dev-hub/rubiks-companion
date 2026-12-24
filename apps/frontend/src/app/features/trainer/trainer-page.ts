import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { ALGORITHM_SETS, AlgorithmSet, METHODS, Method } from './algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from './drills.service';
import { LearningMark } from './learning-mark';
import { LearningState } from './leitner';
import { ProgressFilter, caseLabel, findCases, matchesFilter, normalise } from './library';

const STATES: readonly LearningState[] = ['known', 'learning', 'new'];

@Component({
  selector: 'app-trainer-page',
  imports: [AppLinkPipe, RouterLink, TranslocoPipe, CasePicture, LearningMark],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrainerPage {
  private readonly drills = inject(DrillsService);
  private readonly transloco = inject(TranslocoService);

  protected readonly query = signal('');
  protected readonly filter = signal<ProgressFilter>('all');
  protected readonly method = signal<Method | null>(null);
  // Only the methods with a set to drill: an empty choice would leave a learner wondering what they miss.
  protected readonly methods = METHODS.map((method) => ({
    method,
    count: ALGORITHM_SETS.filter((set) => set.methods.includes(method)).length,
  })).filter((each) => each.count > 0);
  protected readonly filters: readonly ProgressFilter[] = ['all', 'due', 'learning', 'new'];
  protected readonly states = STATES;
  protected readonly caseLabel = caseLabel;

  protected readonly cards = computed(() =>
    ALGORITHM_SETS.map((set) => {
      const progress = set.cases.map((each) => this.drills.progressOf(each.id));

      return {
        set,
        counts: Object.fromEntries(
          STATES.map((state) => [state, progress.filter((each) => each.state === state).length]),
        ) as Record<LearningState, number>,
        due: progress.filter((each) => each.due).length,
        shown: progress.some((each) => matchesFilter(each, this.filter())),
      };
    }),
  );
  protected readonly foundCases = computed(() => findCases(this.query()));
  protected readonly shownCards = computed(() => {
    const found = new Set(this.foundCases().flatMap((each) => each.sets));

    return this.cards().filter(
      (card) =>
        card.shown &&
        (this.method() === null || card.set.methods.includes(this.method()!)) &&
        (normalise(this.query()) === '' || found.has(card.set) || this.nameMatches(card.set)),
    );
  });
  // Each case once, though a case may sit in two sets.
  protected readonly dueCount = computed(
    () => [...this.drills.progress().values()].filter((each) => each.due).length,
  );

  constructor() {
    void this.drills.load();
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  // Searched in the user's language: "PLL en 2 temps" in French.
  private nameMatches(set: AlgorithmSet): boolean {
    return normalise(this.transloco.translate(`trainer.sets.${set.id}.name`)).includes(
      normalise(this.query()),
    );
  }
}
