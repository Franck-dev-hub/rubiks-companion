import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe, translateObjectSignal } from '@jsverse/transloco';
import { map } from 'rxjs';
import { APP_PAGES } from './app.pages';
import { AccountService } from './core/account/account.service';
import { FocusModeService } from './core/focus-mode.service';
import { bareRoute } from './core/shell/bare-route';
import { LanguageService } from './core/i18n/language.service';
import { ThemeService } from './core/theme/theme.service';
import { flushRoute } from './flush-route';
import { LandscapeTimer } from './landscape-timer.service';
import { DataNotice } from './shared/data-notice/data-notice';
import { AccountPanel } from './shared/ui/account-panel/account-panel';
import { AppNav, NAV_COLLAPSED_KEY, NavItem } from './shared/ui/app-nav/app-nav';
import { NativeNotices } from './shared/ui/native-notices/native-notices';
import { ToastOutlet } from './shared/ui/toast/toast-outlet';
import { TopBar } from './shared/ui/top-bar/top-bar';

const OLD_COLLAPSED_KEY = 'rubiks-companion.sidebar-collapsed';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    TranslocoPipe,
    TopBar,
    AppNav,
    AccountPanel,
    ToastOutlet,
    NativeNotices,
    DataNotice,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'shell', '[class.shell--focus]': 'focusMode.on()' },
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly language = inject(LanguageService);
  private readonly labels = translateObjectSignal('app.pages');
  private readonly account = inject(AccountService);
  private readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 56rem)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly focusMode = inject(FocusModeService);
  protected readonly bare = bareRoute();
  protected readonly flush = flushRoute();
  protected readonly menus = computed(() => !this.bare() && this.account.admitted());
  protected readonly home = computed(() => ['/', this.language.language(), APP_PAGES[0].path]);
  // The timer leads in the side menu. It sits in the middle of the five tabs of a phone, under the thumb.
  protected readonly pages = computed<readonly NavItem[]>(() => {
    const [timer, path, trainer, cubes, stats] = APP_PAGES;
    const labels = this.labels() as Record<string, string>;

    return (this.wide() ? APP_PAGES : [path, trainer, timer, cubes, stats]).map((page) => ({
      link: ['/', this.language.language(), page.path],
      label: labels[page.key] ?? page.key,
      icon: page.icon,
    }));
  });

  constructor() {
    // Created at start, so the theme follows the system while no page shows the setting.
    inject(ThemeService);
    inject(LandscapeTimer);
    // The side menu stored its folding under another key before the base.
    const folded = localStorage.getItem(OLD_COLLAPSED_KEY);
    if (folded !== null && localStorage.getItem(NAV_COLLAPSED_KEY) === null) {
      localStorage.setItem(NAV_COLLAPSED_KEY, folded === 'true' ? '1' : '0');
    }
  }
}
