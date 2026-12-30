import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { SOLVING_METHODS } from '../../shared/training/solving-method';
import { SolvingMethodService } from '../../shared/training/solving-method.service';
import { Select } from '../../shared/ui/select/select';
import { SettingsSection } from '../../shared/ui/settings-section/settings-section';
import { BackupRows } from './backup/backup-rows';

/** The section of this app on the settings page of the base. */
@Component({
  selector: 'app-solves-section',
  imports: [BackupRows, RouterLink, Select, SettingsSection, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solves-section.html',
  styleUrl: './solves-section.scss',
})
export class SolvesSection {
  private readonly transloco = inject(TranslocoService);
  protected readonly language = inject(LanguageService).language;
  protected readonly method = inject(SolvingMethodService).method;
  protected readonly methods = computed(() => {
    // Read for its change: the names follow the language.
    this.language();
    const text = (key: string): string => this.transloco.translate(key);

    return [
      ...(this.method() === null ? [{ value: '', label: text('settings.noMethod') }] : []),
      ...SOLVING_METHODS.map((value) => ({ value, label: text(`settings.methods.${value}`) })),
    ];
  });

  protected choose(value: string): void {
    this.method.set(SOLVING_METHODS.find((method) => method === value) ?? null);
  }
}
