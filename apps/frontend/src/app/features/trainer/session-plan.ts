import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconHistory, IconArrowsShuffle } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { Thumb } from '../../shared/thumb/thumb';
import { Icon } from '../../shared/ui/icon/icon';
import { AlgorithmSet } from '../../shared/training/algorithm-sets';
import { ProgressFilter } from './library';
import { LearningMark } from './learning-mark';
import { NEW_CASES_CHOICES, TrainingSessionService } from './training-session.service';

@Component({
  selector: 'app-session-plan',
  imports: [AppLinkPipe, Icon, LearningMark, RouterLink, Thumb, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-plan.html',
  styleUrl: './session-plan.scss',
})
export class SessionPlan {
  protected readonly session = inject(TrainingSessionService);

  readonly set = input.required<AlgorithmSet>();
  readonly filter = input<ProgressFilter>('all');

  protected readonly choices = NEW_CASES_CHOICES;
  protected readonly counts = computed(() => {
    const { due, fresh, free } = this.session.plan(this.set(), this.filter());

    return free.length > 0
      ? [{ key: 'free', icon: IconArrowsShuffle, count: free.length }]
      : [
          { key: 'due', icon: IconHistory, count: due.length },
          { key: 'new', icon: null, count: fresh.length },
        ];
  });
  // The other filters leave no new case to count.
  protected readonly takesNew = computed(() => ['all', 'new'].includes(this.filter()));
}
