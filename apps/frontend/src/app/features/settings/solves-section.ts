import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { SettingsSection } from '../../shared/ui/settings-section/settings-section';
import { BackupRows } from './backup/backup-rows';

/** The section of this app on the settings page of the base. */
@Component({
  selector: 'app-solves-section',
  imports: [BackupRows, RouterLink, SettingsSection, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solves-section.html',
  styleUrl: './solves-section.scss',
})
export class SolvesSection {
  protected readonly language = inject(LanguageService).language;
}
