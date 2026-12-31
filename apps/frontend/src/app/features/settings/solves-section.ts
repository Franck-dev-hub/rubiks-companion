import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { SOLVING_METHODS } from '../../shared/training/solving-method';
import { SolvingMethodService } from '../../shared/training/solving-method.service';
import { Button } from '../../shared/ui/button/button';
import { Dialog } from '../../shared/ui/dialog/dialog';
import { Select } from '../../shared/ui/select/select';
import { SettingsSection } from '../../shared/ui/settings-section/settings-section';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { BackupService } from './backup/backup.service';
import { TimesImport } from './import/times-import';

/** The section of this app on the settings page of the base. */
@Component({
  selector: 'app-solves-section',
  imports: [Button, Dialog, Select, SettingsSection, TimesImport, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solves-section.html',
  styleUrl: './solves-section.scss',
})
export class SolvesSection {
  private readonly transloco = inject(TranslocoService);
  private readonly backup = inject(BackupService);
  private readonly toasts = inject(ToastService);
  protected readonly language = inject(LanguageService).language;
  protected readonly importing = signal(false);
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

  // The browser does not tell when the file is written: the message comes once the download starts.
  protected async download(): Promise<void> {
    await this.backup.save();
    this.toasts.show(this.transloco.translate('localData.saved'), { tone: 'success' });
  }

  protected choose(value: string): void {
    this.method.set(SOLVING_METHODS.find((method) => method === value) ?? null);
  }
}
