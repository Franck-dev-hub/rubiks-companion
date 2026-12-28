import { Injectable, computed, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { formatDates } from './date-range';
import { StatsPeriod, startOf } from './stats-period.service';

// The period in words, to follow others in a list.
@Injectable({ providedIn: 'root' })
export class PeriodName {
  private readonly stats = inject(StatsPeriod);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService).language;

  readonly text = computed(() => {
    const language = this.language();
    const period = this.stats.period();
    const { from, to } = this.stats.inOrder();
    if (period === 'all') {
      return this.transloco.translate('stats.period.always');
    }
    if (period !== 'dates') {
      return this.transloco.translate(`stats.period.long.${period}`).toLocaleLowerCase(language);
    }

    return from === '' || to === ''
      ? this.transloco.translate('stats.period.dates').toLocaleLowerCase(language)
      : formatDates(
          startOf(from),
          startOf(to),
          language,
          this.transloco.translate('stats.curve.until'),
        );
  });
}
