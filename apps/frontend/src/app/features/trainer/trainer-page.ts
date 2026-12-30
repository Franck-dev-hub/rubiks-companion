import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconHistory } from '@tabler/icons-angular';
import { LearningState } from '../../core/case-state';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { Icon } from '../../shared/ui/icon/icon';
import { ALGORITHM_SETS, stepOf } from '../../shared/training/algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from '../../shared/training/drills.service';
import { NoMatch } from './no-match';
import { LevelName } from './level-name';
import { LearningMark } from './learning-mark';
import { ProgressFilter as Filter, countByFilter, matchesFilter } from './library';
import { ProgressFilter } from './progress-filter';
import { LEARNING_STATES } from './state-choice';
import { TrainerMethodService } from './trainer-method.service';
import { TrainerPath } from './trainer-path';
import { TrainerSearch } from './trainer-search';

@Component({
  selector: 'app-trainer-page',
  imports: [
    AppLinkPipe,
    CasePicture,
    Icon,
    LearningMark,
    LevelName,
    NoMatch,
    ProgressFilter,
    RouterLink,
    TrainerPath,
    TrainerSearch,
    TranslocoPipe,
  ],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrainerPage {
  private readonly drills = inject(DrillsService);

  protected readonly filter = signal<Filter>('all');
  private readonly method = inject(TrainerMethodService).method;
  protected readonly states = LEARNING_STATES;
  protected readonly dueIcon = IconHistory;

  protected readonly cards = computed(() =>
    ALGORITHM_SETS.map((set) => {
      const progress = set.cases.map((each) => this.drills.progressOf(each.id));

      return {
        set,
        counts: Object.fromEntries(
          LEARNING_STATES.map((state) => [
            state,
            progress.filter((each) => each.state === state).length,
          ]),
        ) as Record<LearningState, number>,
        due: progress.filter((each) => each.due).length,
        shown: progress.some((each) => matchesFilter(each, this.filter())),
      };
    }),
  );
  protected readonly shownCards = computed(() => {
    const method = this.method();

    return this.cards()
      .filter((card) => card.shown && (method === null || card.set.methods.includes(method)))
      .map((card) => ({ ...card, step: stepOf(card.set, method) }));
  });
  // The cases of the method, each once though it may sit in two sets.
  protected readonly counts = computed(() => {
    const method = this.method();
    const ids = ALGORITHM_SETS.filter(
      (set) => method === null || set.methods.includes(method),
    ).flatMap((set) => set.cases.map((each) => each.id));

    return countByFilter([...new Set(ids)].map((id) => this.drills.progressOf(id)));
  });
  protected readonly dueCount = computed(
    () =>
      [...this.drills.progress()].filter(
        // The path asks for its own gestures again: no set here holds them.
        ([id, { due }]) => due && !id.startsWith('path/'),
      ).length,
  );

  constructor() {
    void this.drills.load();
  }
}
