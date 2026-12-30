import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconArrowsShuffle } from '@tabler/icons-angular';
import { LearningState } from '../../core/case-state';
import { Icon } from '../../shared/ui/icon/icon';
import { AlgorithmPlayer } from './algorithm-player';
import { AlgorithmSet, TrainerCase, lookOf } from '../../shared/training/algorithm-sets';
import { CaseHint } from './case-hint';
import { randomCross } from './cross-solver';
import { DrillsService } from '../../shared/training/drills.service';
import { CaseNames } from './case-names.service';
import { StateChange } from './state-change.service';
import { StateFold } from './state-fold';

// All there is to learn a case, on its own page and before its first drill. The action goes inside.
@Component({
  selector: 'app-case-card',
  imports: [AlgorithmPlayer, CaseHint, Icon, StateFold, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="case-card">
      <header class="case-card__header">
        <h1 class="case-card__name">{{ caseLabel(trainerCase()) }}</h1>
        @if (set().id === 'cross') {
          <button class="case-card__example" type="button" (click)="newExample()">
            <app-icon class="case-card__icon" [icon]="shuffle" />
            <span class="case-card__example-name">{{ 'trainer.cross.example' | transloco }}</span>
          </button>
        }
      </header>
      <app-case-hint class="case-card__hint" [trainerCase]="trainerCase()" [set]="set()" />
      <app-algorithm-player
        class="case-card__player"
        [trainerCase]="trainerCase()"
        [algorithm]="algorithm()"
        [look]="look()"
      />
      <div class="case-card__foot">
        <app-state-fold [state]="progress().state" (chosen)="mark($event)" />
        <ng-content />
      </div>
    </article>
  `,
  styleUrl: './case-card.scss',
})
export class CaseCard {
  private readonly drills = inject(DrillsService);
  private readonly stateChange = inject(StateChange);

  readonly trainerCase = input.required<TrainerCase>();
  readonly set = input.required<AlgorithmSet>();

  protected readonly shuffle = IconArrowsShuffle;
  protected readonly algorithm = linkedSignal(() => this.trainerCase().algorithms[0]);
  protected readonly look = computed(() => lookOf(this.set(), this.trainerCase()));
  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly progress = computed(() => this.drills.progressOf(this.trainerCase().id));

  protected async newExample(): Promise<void> {
    const trainerCase = this.trainerCase();
    const solution = await randomCross(this.set().cases.indexOf(trainerCase) + 1);
    if (trainerCase === this.trainerCase()) {
      this.algorithm.set(solution);
    }
  }

  protected async mark(state: LearningState): Promise<void> {
    await this.stateChange.apply([this.trainerCase().id], state);
  }
}
