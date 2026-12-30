import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AlgorithmSetId } from '../../core/drill';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { ALGORITHM_SETS, AlgorithmSet } from '../../shared/training/algorithm-sets';
import { CaseNames } from './case-names.service';
import { CasePicture } from './case-picture';
import { findCases, normalise } from './library';
import { LevelName } from './level-name';

// What the sets of the last layer do, searched though not shown: their names do not say it.
const DOES: Partial<Record<AlgorithmSetId, 'orient' | 'permute'>> = {
  'oll-2look': 'orient',
  oll: 'orient',
  'pll-2look': 'permute',
  pll: 'permute',
};

// Finds a set or a case, listed right under the field: the page below stays as it was.
@Component({
  selector: 'app-trainer-search',
  imports: [AppLinkPipe, CasePicture, RouterLink, LevelName, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trainer-search.html',
  styleUrl: './trainer-search.scss',
  host: { '(focusout)': 'onFocusOut($event)', '(keydown)': 'onKeyDown($event)' },
})
export class TrainerSearch {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly transloco = inject(TranslocoService);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly query = signal('');
  protected readonly open = signal(false);
  protected readonly cases = computed(() =>
    findCases(this.query(), this.caseLabel, (set) => this.setText(set, 'name')),
  );
  // Searched in the user's language: "PLL en 2 temps" in French.
  protected readonly sets = computed(() => {
    const wanted = normalise(this.query());

    return wanted === ''
      ? []
      : ALGORITHM_SETS.filter((set) =>
          normalise(
            this.setText(set, 'name') + this.setText(set, 'description') + this.purposeOf(set),
          ).includes(wanted),
        );
  });
  protected readonly count = computed(() => this.sets().length + this.cases().length);
  protected readonly listed = computed(() => this.open() && normalise(this.query()) !== '');

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.open.set(true);
  }

  private setText(set: AlgorithmSet, part: 'name' | 'description'): string {
    return this.transloco.translate(`trainer.sets.${set.id}.${part}`);
  }

  private purposeOf({ id }: AlgorithmSet): string {
    const purpose = DOES[id];

    return purpose === undefined ? '' : this.transloco.translate(`trainer.does.${purpose}`);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.open.set(false);
    }
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (!this.listed()) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      this.field().nativeElement.focus();
      this.open.set(false);

      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const stops = [
      this.field().nativeElement,
      ...this.host.nativeElement.querySelectorAll<HTMLElement>('.trainer-search__result'),
    ];
    const current = stops.indexOf(document.activeElement as HTMLInputElement);
    stops[Math.min(stops.length - 1, Math.max(0, current + step))].focus();
  }
}
