import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppVersionService } from '../../core/app-version.service';
import { LANGUAGES, Language, LanguageService } from '../../core/language.service';
import { ThemeChoice, ThemeService } from '../../core/theme.service';
import { CsTimerImport } from '../import/cstimer-import';

// Each language named in itself, so a reader lost in another language finds theirs.
const LANGUAGE_NAMES: Record<Language, string> = {
  'en-GB': 'English (UK)',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
};

@Component({
  selector: 'app-settings-page',
  imports: [TranslocoPipe, RouterLink, CsTimerImport],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  protected readonly theme = inject(ThemeService);
  protected readonly language = inject(LanguageService);
  protected readonly appVersion = inject(AppVersionService);

  protected readonly themes: { value: ThemeChoice; label: string }[] = [
    { value: 'system', label: 'settings.themeSystem' },
    { value: 'light', label: 'settings.themeLight' },
    { value: 'dark', label: 'settings.themeDark' },
  ];
  protected readonly languages = LANGUAGES.map((value) => ({ value, name: LANGUAGE_NAMES[value] }));

  protected readonly step = signal<'settings' | 'import'>('settings');
}
