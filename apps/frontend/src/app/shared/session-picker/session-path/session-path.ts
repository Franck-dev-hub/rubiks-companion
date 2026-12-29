import { CdkObserveContent } from '@angular/cdk/observers';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { IconStack2 } from '@tabler/icons-angular';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubeIcon } from '../../cubes/cube-icon';
import { EventIcon } from '../../cubes/event-icon';
import { FilterBar } from '../../filters/filter-bar';
import { Icon } from '../../ui/icon/icon';
import { SESSION_CHOICE } from '../session-choice';
import { SessionField } from '../session-sheet/session-sheet';

// The least telling last: the event goes first.
const FIRST_HIDDEN = ['session-path__name--all', 'session-path__name--event'];
const CUT = 'session-path--cut';
const HIDDEN = 'session-path__name--hidden';

// What the timer records into, or what the stats show: the cube, the event and the session. Each part opens its choices.
@Component({
  selector: 'app-session-path',
  imports: [CdkObserveContent, CubeIcon, EventIcon, FilterBar, Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-path.html',
  styleUrl: './session-path.scss',
})
export class SessionPath {
  protected readonly choice = inject(SESSION_CHOICE);
  protected readonly allIcon = IconStack2;
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService).language;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // What else the page shows a choice of, for the bar of a phone.
  readonly extra = input<string | null>(null);
  // Null for all three.
  readonly opened = output<SessionField | null>();

  protected readonly detail = computed(() => {
    const [event, session] = [this.choice.event(), this.choice.session()];
    const names = [
      event && this.transloco.translate(`events.${event.kind}`),
      session === null
        ? this.transloco.translate('picker.all').toLocaleLowerCase(this.language())
        : (session.name ?? this.transloco.translate('sessions.default')),
      this.extra(),
    ];

    return names.filter(Boolean).join(', ');
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // jsdom has none, and lays nothing out.
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver(() => this.fit());
      observer.observe(this.host);
      // Measured in the fallback face until then, whose letters have other widths.
      void document.fonts.ready.then(() => this.fit());
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // Hides the event, then "All", then the longest name, until the path fits: icons and colours stay.
  // Classes are set by hand: each try is measured before the browser paints.
  protected fit(): void {
    const path = this.host.querySelector('.session-path');
    const names = [...this.host.querySelectorAll<HTMLElement>('.session-path__name')];
    path?.classList.remove(CUT);
    names.forEach((name) => name.classList.remove(HIDDEN));
    const rank = (name: HTMLElement): number =>
      FIRST_HIDDEN.findIndex((each) => name.classList.contains(each));
    names.sort((a, b) => rank(b) - rank(a) || b.offsetWidth - a.offsetWidth);
    const fits = (): boolean =>
      path === null ||
      // Not clientWidth: rounded down, it would hide a name for half a pixel.
      path.getBoundingClientRect().width <= this.host.getBoundingClientRect().width;
    // The last one is cut short instead: icons alone would not say which cube.
    for (const name of names.slice(0, -1)) {
      if (fits()) {
        return;
      }
      name.classList.add(HIDDEN);
    }
    path?.classList.toggle(CUT, !fits());
  }
}
