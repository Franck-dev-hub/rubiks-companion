import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideChevronLeft, LucideChevronRight, LucideX } from '@lucide/angular';
import { SheetHandle } from '../../core/sheet-handle';
import { focusChoice } from '../ui/focus-choice';
import { Icon } from '../ui/icon/icon';

export interface FilterField {
  id: string;
  label: string;
  value: string;
  // The title over its choices.
  ask: string;
}

// Every filter of a page on a line each, with its value. A line opens its choices, then comes back.
// A choice counts at once: the button at the foot only closes the sheet.
@Component({
  selector: 'app-filter-sheet',
  imports: [Icon, NgTemplateOutlet, SheetHandle, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-sheet.html',
  styleUrl: './filter-sheet.scss',
})
export class FilterSheet {
  private readonly changes = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  readonly heading = input.required<string>();
  readonly fields = input.required<readonly FilterField[]>();
  // Draws the choices of the field it is given the id of.
  readonly choices = input.required<TemplateRef<{ $implicit: string }>>();
  // Draws the icon of the field it is given the id of.
  readonly icon = input.required<TemplateRef<{ $implicit: string }>>();
  // What the page shows with these filters, as "12 solves".
  readonly result = input<string | null>(null);

  protected readonly icons = {
    back: LucideChevronLeft,
    open: LucideChevronRight,
    close: LucideX,
  };
  private readonly fieldId = signal<string | null>(null);
  protected readonly field = computed(
    () => this.fields().find(({ id }) => id === this.fieldId()) ?? null,
  );
  // Opened on one field, from its own button: there is no list of filters to go back to.
  protected readonly alone = signal(false);

  // On the choices of one field, or on every filter.
  open(field: string | null): void {
    this.alone.set(field !== null);
    this.show(field);
    this.changes.detectChanges();
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  // A choice was made.
  done(): void {
    if (this.alone()) {
      this.close();
    } else {
      this.back();
    }
  }

  protected show(field: string | null): void {
    this.fieldId.set(field);
    if (field !== null) {
      this.focusAfter((dialog) => focusChoice(dialog.querySelector('.filter-sheet__choices')));
    }
  }

  protected back(): void {
    const index = this.fields().findIndex(({ id }) => id === this.fieldId());
    this.show(null);
    this.focusAfter((dialog) =>
      dialog.querySelectorAll<HTMLElement>('.filter-sheet__field')[index]?.focus(),
    );
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  // The tapped button is gone with its view: the keyboard goes on in the next one.
  private focusAfter(focus: (dialog: HTMLElement) => void): void {
    afterNextRender(() => focus(this.dialog().nativeElement), { injector: this.injector });
  }
}
