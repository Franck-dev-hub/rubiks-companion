import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppVersionService } from './core/app-version.service';
import { FocusModeService } from './core/focus-mode.service';

const COLLAPSED_KEY = 'rubiks-companion.sidebar-collapsed';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslocoPipe],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  // Desktop only: the sidebar keeps its icons, and the choice survives a reload.
  protected readonly focusMode = inject(FocusModeService);
  protected readonly collapsed = signal(localStorage.getItem(COLLAPSED_KEY) === 'true');
  protected readonly appVersion = inject(AppVersionService);

  // Always an odd number of tabs, so the timer, the main one, sits in the middle.
  protected readonly tabs = [
    { path: '/trainer', label: 'nav.trainer', icon: 'trainer', exact: false },
    { path: '/', label: 'nav.timer', icon: 'timer', exact: true },
    { path: '/stats', label: 'nav.stats', icon: 'stats', exact: false },
  ];

  protected toggleSidebar(): void {
    this.collapsed.update((collapsed) => !collapsed);
    localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
  }
}
