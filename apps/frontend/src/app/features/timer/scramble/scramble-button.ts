import { Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconChevronLeft, IconChevronRight, IconRotateClockwise } from '@tabler/icons-angular';
import { Icon } from '../../../shared/ui/icon/icon';
import { ScrambleState } from './scramble-state.service';

const HOLD_MS = 450;

// A tap gives a new scramble, a hold opens the way back to those already shown.
@Component({
  selector: 'app-scramble-button',
  imports: [Icon, TranslocoPipe],
  templateUrl: './scramble-button.html',
  styleUrl: './scramble-button.scss',
})
export class ScrambleButton {
  protected readonly scramble = inject(ScrambleState);
  protected readonly icons = {
    renew: IconRotateClockwise,
    previous: IconChevronLeft,
    next: IconChevronRight,
  };
  private readonly button = viewChild.required<ElementRef<HTMLElement>>('button');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private holding: ReturnType<typeof setTimeout> | undefined;
  private held = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.holding));
  }

  isOpen(): boolean {
    return this.menu().nativeElement.matches(':popover-open');
  }

  protected press(event: PointerEvent): void {
    this.held = false;
    if (event.button === 0) {
      this.holding = setTimeout(() => this.openHeld(), HOLD_MS);
    }
  }

  protected release(): void {
    clearTimeout(this.holding);
    this.holding = undefined;
  }

  // Also the right click and the menu key.
  protected openMenu(event: Event): void {
    event.preventDefault();
    // A phone may send it during the hold, before the delay is over.
    if (this.holding === undefined) {
      this.show();
    } else {
      this.openHeld();
    }
  }

  protected renew(event: Event): void {
    // The browser would open the menu, which the button names as its own.
    event.preventDefault();
    if (this.held) {
      this.held = false;

      return;
    }
    if (this.isOpen()) {
      this.menu().nativeElement.hidePopover();
    }
    void this.scramble.nextScramble();
  }

  private openHeld(): void {
    this.release();
    this.held = true;
    this.show();
  }

  private show(): void {
    const menu = this.menu().nativeElement;
    const { right, bottom } = this.button().nativeElement.getBoundingClientRect();
    menu.style.right = `${document.documentElement.clientWidth - right}px`;
    menu.style.top = `${bottom + 6}px`;
    if (!this.isOpen()) {
      menu.showPopover();
    }
  }
}
