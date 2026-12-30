import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { SheetHandle } from '../../core/sheet-handle';
import {
  SCRAMBLE_MODES,
  ScrambleMode,
  TimeEntry,
  TimerSettingsService,
} from '../../core/timer-settings.service';
import { Thumb } from '../../shared/thumb/thumb';

// The timer's own options, opened from the gear in its bar.
@Component({
  selector: 'app-timer-options',
  imports: [AppLinkPipe, RouterLink, SheetHandle, Thumb, TranslocoPipe],
  templateUrl: './timer-options.html',
  styleUrl: './timer-options.scss',
})
export class TimerOptions {
  protected readonly settings = inject(TimerSettingsService);
  protected readonly scrambleModes: { value: ScrambleMode; label: string }[] = SCRAMBLE_MODES.map(
    (value) => ({ value, label: `settings.scrambles.${value}` }),
  );
  protected readonly timeEntries: { value: TimeEntry; label: string }[] = [
    { value: 'timer', label: 'settings.timeEntry.timer' },
    { value: 'typed', label: 'settings.timeEntry.typed' },
  ];
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
