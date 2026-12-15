import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LANGUAGES, Language, LanguageService } from '../../core/language.service';
import { ThemeChoice, ThemeService } from '../../core/theme.service';
import { CsTimerImport } from '../import/cstimer-import';
import {
  SCRAMBLE_MODES,
  CubeViewMode,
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
  selector: 'app-settings-page',
  imports: [TranslocoPipe, RouterLink, CsTimerImport],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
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
  protected readonly cubeViews: { value: CubeViewMode; label: string }[] = [
    { value: 'flat', label: 'settings.smartCube.flat' },
    { value: '3d', label: 'settings.smartCube.threeD' },
  ];
  protected readonly languages = LANGUAGES.map((value) => ({ value, name: LANGUAGE_NAMES[value] }));

  protected readonly step = signal<'settings' | 'import'>('settings');
}
