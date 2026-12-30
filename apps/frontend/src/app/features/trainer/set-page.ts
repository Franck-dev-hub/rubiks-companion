import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconCheck, IconChevronLeft, IconHistory, IconPencil } from '@tabler/icons-angular';
import { LearningState } from '../../core/case-state';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { Icon } from '../../shared/ui/icon/icon';
import { ALGORITHM_SETS, stepOf } from '../../shared/training/algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from '../../shared/training/drills.service';
import { LearningMark } from './learning-mark';
import { CaseNames } from './case-names.service';
import { NoMatch } from './no-match';
import { ProgressFilter as Filter, countByFilter, matchesFilter } from './library';
import { ProgressFilter } from './progress-filter';
import { SessionPlan } from './session-plan';
import { SetLevel } from './set-level';
import { StateChange } from './state-change.service';
import { StateChoice } from './state-choice';
import { TrainerMethodService } from './trainer-method.service';
import { TrainerPath } from './trainer-path';

@Component({
  selector: 'app-set-page',
  imports: [
    AppLinkPipe,
    CasePicture,
    Icon,
    LearningMark,
    NgTemplateOutlet,
    NoMatch,
    ProgressFilter,
    RouterLink,
    SessionPlan,
    SetLevel,
    StateChoice,
    TrainerPath,
    TranslocoPipe,
  ],
  templateUrl: './set-page.html',
  styleUrl: './set-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SetPage {
  private readonly drills = inject(DrillsService);
  private readonly stateChange = inject(StateChange);
  private readonly method = inject(TrainerMethodService).method;

  readonly set = input.required<string>();

  protected readonly icons = {
    back: IconChevronLeft,
    check: IconCheck,
    due: IconHistory,
    edit: IconPencil,
  };
  protected readonly filter = signal<Filter>('all');
  protected readonly editing = signal(false);
  protected readonly chosen = signal<ReadonlySet<string>>(new Set());
  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly shortName = inject(CaseNames).short;
  protected readonly algorithmSet = computed(
    () => ALGORITHM_SETS.find((each) => each.id === this.set()) ?? null,
  );
  // Outside the chosen method, a step of layer by layer still says where it comes: a beginner may not have chosen.
  protected readonly step = computed(() => {
    const set = this.algorithmSet();

    return set && (stepOf(set, this.method()) ?? stepOf(set, 'lbl'));
  });
  protected readonly groups = computed(() => {
    const set = this.algorithmSet();
    const groups = set?.groups ?? [{ shape: null, cases: set?.cases ?? [] }];

    return groups
      .map(({ shape, cases }) => ({
        shape,
        tiles: cases
          .map((trainerCase) => ({ trainerCase, progress: this.drills.progressOf(trainerCase.id) }))
          .filter((tile) => matchesFilter(tile.progress, this.filter())),
      }))
      .filter((group) => group.tiles.length > 0);
  });
  protected readonly tiles = computed(() => this.groups().flatMap((group) => group.tiles));
  protected readonly counts = computed(() =>
    countByFilter(
      (this.algorithmSet()?.cases ?? []).map((each) => this.drills.progressOf(each.id)),
    ),
  );

  // Only what is on screen: a case hidden by the filter is never changed unseen.
  protected readonly selected = computed(() =>
    this.tiles()
      .map((tile) => tile.trainerCase.id)
      .filter((id) => this.chosen().has(id)),
  );

  constructor() {
    void this.drills.load();
  }

  protected editCases(editing: boolean): void {
    this.editing.set(editing);
    this.chosen.set(new Set());
  }

  protected toggle(id: string): void {
    this.chosen.update((chosen) => {
      const next = new Set(chosen);
      if (!next.delete(id)) {
        next.add(id);
      }

      return next;
    });
  }

  protected toggleAll(): void {
    const all = this.selected().length === this.tiles().length;
    this.chosen.set(new Set(all ? [] : this.tiles().map((tile) => tile.trainerCase.id)));
  }

  protected async mark(state: LearningState): Promise<void> {
    await this.stateChange.apply(this.selected(), state);
    this.editCases(false);
  }

  protected time(ms: number): string {
    return formatCentiseconds(Math.floor(ms / 10));
  }
}
