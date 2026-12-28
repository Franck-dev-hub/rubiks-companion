import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideCalendarRange, LucideChevronDown, LucideX } from '@lucide/angular';
import { SheetHandle } from '../../core/sheet-handle';
import { Icon } from '../ui/icon/icon';
import { PeriodFields } from './period-fields';
import { StatsPeriod } from './stats-period.service';

// The period of the stats: a chip and its sheet. On a phone the sheet of filters holds it.
@Component({
  selector: 'app-period-filter',
  imports: [Icon, PeriodFields, SheetHandle, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './period-filter.html',
  styleUrl: './period-filter.scss',
})
export class PeriodFilter {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  // The first and the last thing done.
  readonly oldest = input<number | null>(null);
  readonly newest = input<number | null>(null);

  protected readonly stats = inject(StatsPeriod);
  protected readonly icons = {
    dates: LucideCalendarRange,
    open: LucideChevronDown,
    close: LucideX,
  };

  protected open(): void {
    this.dialog().nativeElement.showModal();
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
