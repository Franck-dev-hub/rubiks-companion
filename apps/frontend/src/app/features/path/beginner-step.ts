import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  IconChevronLeft,
  IconChevronRight,
  IconListNumbers,
  IconPlayerTrackNext,
  IconRefresh,
} from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { Icon } from '../../shared/ui/icon/icon';
import { PageGuide } from './page-guide';
import { PagePlayer } from './page-player';
import { PageRows } from './page-rows';
import { PATH_STEPS } from './path-steps';
import { PathService } from './path.service';

// A step, one page at a time: a cube that shows it, and one thing to do.
@Component({
  selector: 'app-beginner-step',
  imports: [AppLinkPipe, Icon, PageGuide, PageRows, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [PagePlayer],
  host: {
    '(document:keydown.arrowLeft)': 'back()',
    '(document:keydown.arrowRight)': 'forward()',
  },
  templateUrl: './beginner-step.html',
  styleUrl: './beginner-step.scss',
})
export class BeginnerStep {
  protected readonly path = inject(PathService);
  protected readonly player = inject(PagePlayer);
  protected readonly steps = PATH_STEPS;
  protected readonly backIcon = IconChevronLeft;
  protected readonly openIcon = IconChevronRight;
  protected readonly againIcon = IconRefresh;
  protected readonly stepsIcon = IconListNumbers;
  protected readonly passIcon = IconPlayerTrackNext;

  protected readonly step = computed(() => PATH_STEPS[this.path.stepIndex()]);
  protected readonly page = computed(() => this.step().pages[this.path.pageIndex()]);
  protected readonly last = computed(() => this.path.pageIndex() === this.step().pages.length - 1);
  // How far each step has gone, in percent.
  protected readonly progress = computed(() =>
    PATH_STEPS.map(({ id, pages }, index) => {
      const current = this.path.stepIndex();

      return {
        id,
        part:
          index < current
            ? 100
            : index > current
              ? 0
              : ((this.path.pageIndex() + 1) / pages.length) * 100,
      };
    }),
  );
  // The gesture to learn before the page makes sense.
  protected readonly toLearn = computed(() => {
    const { lesson } = this.page();

    return lesson !== null && !this.path.learnt(lesson) ? lesson : null;
  });

  // The next gesture, then the next page.
  protected forward(): void {
    if (this.player.ended() || this.toLearn() !== null) {
      this.path.forward();
    } else {
      this.player.next();
    }
  }

  protected back(): void {
    if (this.player.atStart()) {
      this.path.back();
    } else {
      this.player.previous();
    }
  }
}
