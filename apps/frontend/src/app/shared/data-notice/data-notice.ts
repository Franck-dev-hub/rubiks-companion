import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { FocusModeService } from '../../core/focus-mode.service';
import { LanguageService } from '../../core/i18n/language.service';
import { Button } from '../ui/button/button';
import { ToastService } from '../ui/toast/toast.service';
import { beforeV1 } from './before-v1';

export const DATA_NOTICE_KEY = 'rubiks-companion.data-notice-seen';

// The warning before 1.0, once per device: only a click counts as read, so an ignored card comes back.
@Component({
  selector: 'app-data-notice',
  imports: [RouterLink, TranslocoPipe, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-notice.html',
  styleUrl: './data-notice.scss',
})
export class DataNotice {
  private readonly focusMode = inject(FocusModeService);
  private readonly toasts = inject(ToastService).toasts;
  private readonly beforeV1 = beforeV1();
  private readonly seen = signal(localStorage.getItem(DATA_NOTICE_KEY) !== null);

  protected readonly language = inject(LanguageService);
  // A toast sits at the same place: the card makes way, then comes back.
  protected readonly shown = computed(
    () =>
      this.beforeV1() &&
      !this.seen() &&
      !this.focusMode.busy() &&
      !this.focusMode.on() &&
      this.toasts().length === 0,
  );

  protected close(): void {
    localStorage.setItem(DATA_NOTICE_KEY, '1');
    this.seen.set(true);
  }
}
