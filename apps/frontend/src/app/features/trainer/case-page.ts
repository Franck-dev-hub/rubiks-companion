import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { Icon } from '../../shared/ui/icon/icon';
import { ALGORITHM_SETS } from '../../shared/training/algorithm-sets';
import { CaseCard } from './case-card';
import { DrillsService } from '../../shared/training/drills.service';
import { CaseNames } from './case-names.service';

@Component({
  selector: 'app-case-page',
  imports: [AppLinkPipe, CaseCard, Icon, RouterLink, TranslocoPipe],
  templateUrl: './case-page.html',
  styleUrl: './case-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CasePage {
  private readonly drills = inject(DrillsService);

  readonly set = input.required<string>();
  readonly caseId = input<string>();

  protected readonly previousIcon = IconChevronLeft;
  protected readonly nextIcon = IconChevronRight;
  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly shown = computed(() => {
    const set = ALGORITHM_SETS.find((each) => each.id === this.set());
    const index = set?.cases.findIndex((each) => each.id === this.caseId()) ?? -1;
    if (set === undefined || index === -1) {
      return null;
    }
    const count = set.cases.length;

    return {
      set,
      trainerCase: set.cases[index],
      place: `${index + 1} / ${count}`,
      previous: set.cases[(index + count - 1) % count],
      next: set.cases[(index + 1) % count],
    };
  });
  protected readonly times = computed(() => this.drills.averagesOf(this.caseId() ?? ''));

  constructor() {
    void this.drills.load();
  }

  protected time(ms: number): string {
    return formatCentiseconds(Math.floor(ms / 10));
  }
}
