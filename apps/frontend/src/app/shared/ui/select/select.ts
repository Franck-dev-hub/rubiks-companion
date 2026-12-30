import { CdkListbox, CdkOption, ListboxValueChangeEvent } from '@angular/cdk/listbox';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { IconCheck, IconChevronDown } from '@tabler/icons-angular';
import { Icon } from '../icon/icon';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

const GAP = 6;
const EDGE = 8;

// A list under the look of the app, the same in every browser.
@Component({
  selector: 'app-select',
  imports: [CdkListbox, CdkOption, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './select.html',
  styleUrl: './select.scss',
})
export class Select {
  readonly options = input.required<readonly SelectOption[]>();
  readonly label = input.required<string>();
  readonly value = model.required<string>();
  // The side of the button the list lines up with.
  readonly align = input<'start' | 'end'>('start');

  protected readonly icons = { chevron: IconChevronDown, check: IconCheck };
  protected readonly open = signal(false);
  protected wasOpen = false;
  protected readonly current = computed(
    () => this.options().find(({ value }) => value === this.value())?.label ?? '',
  );
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('button');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly listbox = viewChild.required(CdkListbox);
  private readonly closeOnMove = (event: Event): void => {
    // The list itself scrolls when it is long.
    if (event.target !== this.list().nativeElement) {
      this.hide();
    }
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => this.follow(false));
  }

  // The press has already closed an open list, as a tap outside it: the click must not open it again.
  protected toggle(event: MouseEvent): void {
    const pressed = event.detail > 0;
    if (pressed && this.wasOpen) {
      this.hide();
    } else {
      this.list().nativeElement.showPopover();
    }
  }

  protected onToggle(event: Event): void {
    const open = (event as ToggleEvent).newState === 'open';
    this.open.set(open);
    this.follow(open);
    if (open) {
      this.place();
      this.listbox().focus();
    } else {
      this.list().nativeElement.style.visibility = '';
    }
  }

  // The arrows open it, as they do on a native list.
  protected onArrow(event: Event): void {
    event.preventDefault();
    this.list().nativeElement.showPopover();
  }

  protected choose({ value }: ListboxValueChangeEvent<string>): void {
    const [chosen]: readonly (string | undefined)[] = value;
    if (chosen !== undefined) {
      this.value.set(chosen);
    }
  }

  // The page behind has shortcuts of its own.
  protected onKeyDown(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Tab') {
      this.hide();
    }
    // The listbox says nothing when the current choice is chosen again: closed from here.
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.close();
    }
    if (event.key === 'Escape') {
      // Only the list closes, not the dialog it sits in.
      event.preventDefault();
      this.close();
    }
  }

  protected close(): void {
    this.hide();
    this.button().nativeElement.focus();
  }

  private hide(): void {
    this.list().nativeElement.hidePopover();
  }

  private place(): void {
    const list = this.list().nativeElement;
    const button = this.button().nativeElement.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const below = clientHeight - button.bottom - GAP - EDGE;
    const above = button.top - GAP - EDGE;
    list.style.minWidth = `${button.width}px`;
    list.style.maxHeight = 'none';
    const up = list.offsetHeight > below && above > below;
    list.style.maxHeight = `${up ? above : below}px`;
    list.style.top = up ? 'auto' : `${button.bottom + GAP}px`;
    list.style.bottom = up ? `${clientHeight - button.top + GAP}px` : 'auto';
    const start = this.align() === 'end' ? button.right - list.offsetWidth : button.left;
    const left = Math.min(start, clientWidth - list.offsetWidth - EDGE);
    list.style.left = `${Math.max(EDGE, left)}px`;
    list.style.visibility = 'visible';
  }

  // It would stay behind while the page moves.
  private follow(on: boolean): void {
    if (on) {
      document.addEventListener('scroll', this.closeOnMove, { capture: true });
      window.addEventListener('resize', this.closeOnMove);
    } else {
      document.removeEventListener('scroll', this.closeOnMove, { capture: true });
      window.removeEventListener('resize', this.closeOnMove);
    }
  }
}
