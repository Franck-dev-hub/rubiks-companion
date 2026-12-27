import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { ALGORITHM_SETS } from './algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from './drills.service';
import { LearningMark } from './learning-mark';
import { ProgressFilter, caseLabel, matchesFilter } from './library';

@Component({
  selector: 'app-set-page',
  imports: [AppLinkPipe, RouterLink, TranslocoPipe, CasePicture, LearningMark],
  templateUrl: './set-page.html',
  styleUrl: './set-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SetPage {
  private readonly drills = inject(DrillsService);

  readonly set = input.required<string>();

  protected readonly filter = signal<ProgressFilter>('all');
  protected readonly filters: readonly ProgressFilter[] = ['all', 'due', 'learning'];
  protected readonly caseLabel = caseLabel;
  protected readonly algorithmSet = computed(
    () => ALGORITHM_SETS.find((each) => each.id === this.set()) ?? null,
  );
  protected readonly tiles = computed(() =>
    (this.algorithmSet()?.cases ?? [])
      .map((trainerCase) => ({ trainerCase, progress: this.drills.progressOf(trainerCase.id) }))
      .filter((tile) => matchesFilter(tile.progress, this.filter())),
  );
  protected readonly dueCount = computed(
    () =>
      (this.algorithmSet()?.cases ?? []).filter((each) => this.drills.progressOf(each.id).due)
        .length,
  );

  constructor() {
    void this.drills.load();
  }

  protected time(ms: number | null): string {
    return ms === null ? '-' : formatCentiseconds(Math.floor(ms / 10));
  }
}
