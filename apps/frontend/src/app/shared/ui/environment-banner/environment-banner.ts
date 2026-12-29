import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';
import { IconChevronDown } from '@tabler/icons-angular';
import { AppVersionService } from '../../../core/version/app-version.service';
import { Icon } from '../icon/icon';

const FOLDED = 'environment-banner-folded';
// As --duration in tokens.css.
const SLIDE_MS = 200;

/** A strip along the top of every page outside prod, so a test copy is never taken for the real one. */
@Component({
  selector: 'app-environment-banner',
  imports: [TranslocoPipe, Icon],
  providers: [provideTranslocoScope('ui')],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './environment-banner.html',
  styleUrl: './environment-banner.css',
})
export class EnvironmentBanner {
  private readonly environment = inject(AppVersionService).environment;
  private readonly app = inject(ApplicationRef);
  private readonly tab = viewChild<ElementRef<HTMLElement>>('tab');
  protected readonly icons = { unfold: IconChevronDown };
  // Folded for this tab only: a new tab shows the name again.
  protected readonly folded = signal(sessionStorage.getItem(FOLDED) !== null);

  protected readonly shown = computed(() => {
    const environment = this.environment();

    return environment === 'prod' ? null : environment;
  });

  protected toggle(): void {
    const folded = !this.folded();
    if (folded) {
      sessionStorage.setItem(FOLDED, '1');
    } else {
      sessionStorage.removeItem(FOLDED);
    }
    const tab = this.tab()?.nativeElement;
    const from = tab && frame(tab);
    this.folded.set(folded);
    if (!tab || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    // The tab travels between the centre and the corner as one box: its content swaps at the start.
    this.app.tick();
    tab.animate([from, frame(tab)], { duration: SLIDE_MS, easing: 'ease' });
  }
}

// Where the tab sits in the strip, in pixels: left, top and size animate, where auto and 50% would jump.
function frame(tab: HTMLElement): Keyframe {
  const strip = tab.offsetParent ?? document.body;
  const box = tab.getBoundingClientRect();
  const origin = strip.getBoundingClientRect();

  return {
    left: `${box.left - origin.left - strip.clientLeft}px`,
    top: `${box.top - origin.top - strip.clientTop}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    translate: 'none',
    borderRadius: getComputedStyle(tab).borderRadius,
  };
}
