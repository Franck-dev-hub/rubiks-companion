import { ChangeDetectionStrategy, Component, computed, inject, model } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { Select } from '../ui/select/select';
import { SOLVING_METHODS, SolvingMethod } from './solving-method';
import { SolvingMethodService } from './solving-method.service';

const OWN = '';

// The method of a session: the user's, unless the session tries another one.
@Component({
  selector: 'app-method-field',
  imports: [Select, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="method-field__label">{{ 'settings.sessionMethod' | transloco }}</span>
    <app-select
      class="method-field__select"
      align="end"
      [label]="'settings.sessionMethod' | transloco"
      [options]="options()"
      [value]="method() ?? ''"
      (valueChange)="choose($event)"
    />
    <!-- Keys built at run time, for the key check. -->
    <!-- t(settings.usualMethod, settings.ownMethod) -->
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      --select-ground: var(--color-ground);
    }

    .method-field__label {
      font-weight: 600;
    }
  `,
})
export class MethodField {
  readonly method = model<SolvingMethod>();

  private readonly own = inject(SolvingMethodService).method;
  private readonly language = inject(LanguageService);
  private readonly transloco = inject(TranslocoService);
  protected readonly options = computed(() => {
    // Read for its change: the names follow the language.
    this.language.language();
    const own = this.own();
    const text = (key: string, params = {}): string => this.transloco.translate(key, params);

    return [
      {
        value: OWN,
        label:
          own === null
            ? text('settings.usualMethod')
            : text('settings.ownMethod', { method: text(`settings.methods.${own}`) }),
      },
      ...SOLVING_METHODS.map((value) => ({ value, label: text(`settings.methods.${value}`) })),
    ];
  });

  protected choose(value: string): void {
    this.method.set(SOLVING_METHODS.find((method) => method === value));
  }
}
