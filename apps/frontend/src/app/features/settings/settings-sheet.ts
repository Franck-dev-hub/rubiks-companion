import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LANGUAGES, Language, LanguageService } from '../../core/language.service';
import { ThemeChoice, ThemeService } from '../../core/theme.service';
import { CsTimerImport } from '../import/cstimer-import';
import {
  SCRAMBLE_MODES,
  ScrambleMode,
  TimerSettingsService,
} from '../timer/timer-settings.service';

// Each language named in itself, so a reader lost in another language finds theirs.
const LANGUAGE_NAMES: Record<Language, string> = {
  'en-GB': 'English (UK)',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
};

@Component({
  selector: 'app-settings-sheet',
  imports: [TranslocoPipe, CsTimerImport],
  templateUrl: './settings-sheet.html',
  styleUrl: './settings-sheet.scss',
})
export class SettingsSheet {
  protected readonly timer = inject(TimerSettingsService);
  protected readonly theme = inject(ThemeService);
  protected readonly language = inject(LanguageService);

  protected readonly themes: { value: ThemeChoice; label: string }[] = [
    { value: 'system', label: 'settings.themeSystem' },
    { value: 'light', label: 'settings.themeLight' },
    { value: 'dark', label: 'settings.themeDark' },
  ];
  protected readonly scrambleModes: { value: ScrambleMode; label: string }[] = SCRAMBLE_MODES.map(
    (value) => ({ value, label: `settings.scrambles.${value}` }),
  );
  protected readonly languages = LANGUAGES.map((value) => ({ value, name: LANGUAGE_NAMES[value] }));

  protected readonly step = signal<'settings' | 'import'>('settings');
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.step.set('settings');
    this.dialog().nativeElement.showModal();
  }

  // Read from the dialog itself: its close event comes a task later than the close.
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
