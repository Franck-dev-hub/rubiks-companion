import { Component, ElementRef, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

// A pull this far closes the sheet: a shorter one springs back.
const PULL_TO_CLOSE = 100;
// Below this, the finger only tapped.
const TAP = 8;
const SLIDE_MS = 200;

// The bar on top of a phone's bottom sheet: pulled down or tapped, it closes the sheet it sits in.
@Component({
  selector: 'app-sheet-handle',
  imports: [TranslocoPipe],
  template: `
    <button
      type="button"
      class="sheet-handle"
      [attr.aria-label]="'sheet.close' | transloco"
      (pointerdown)="onPullStart($event)"
      (pointermove)="onPull($event)"
      (pointerup)="onPullEnd()"
      (pointercancel)="onPullEnd()"
      (click)="onClick()"
      (keydown.arrowdown)="slideOut()"
    >
      <span class="sheet-handle__bar"></span>
    </button>
  `,
  styleUrl: './sheet-handle.scss',
})
export class SheetHandle {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private from: number | null = null;
  private pulled = 0;
  // A pull ends on the handle too: its click is not a tap.
  private pulledFar = false;

  protected onPullStart(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.from = event.clientY;
    this.pulled = 0;
    this.pulledFar = false;
  }

  protected onPull(event: PointerEvent): void {
    const sheet = this.sheet();
    if (this.from === null || sheet === null) {
      return;
    }
    this.pulled = Math.max(0, event.clientY - this.from);
    sheet.style.translate = `0 ${this.pulled}px`;
  }

  protected onPullEnd(): void {
    if (this.from === null) {
      return;
    }
    this.from = null;
    this.pulledFar = this.pulled >= TAP;
    if (this.pulled >= PULL_TO_CLOSE) {
      this.slideOut();
    } else {
      this.slide('0 0', () => undefined);
    }
  }

  protected onClick(): void {
    if (this.pulledFar) {
      this.pulledFar = false;
    } else {
      this.slideOut();
    }
  }

  protected slideOut(): void {
    this.slide('0 100%', () => this.sheet()?.close());
  }

  // Slides the sheet from where the finger left it, then lets its own styles take over again.
  private slide(to: string, then: () => void): void {
    const sheet = this.sheet();
    if (sheet === null) {
      return;
    }
    const done = (): void => {
      then();
      sheet.style.translate = '';
    };
    if (
      typeof sheet.animate !== 'function' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      done();

      return;
    }
    const from = sheet.style.translate || '0 0';
    sheet
      .animate([{ translate: from }, { translate: to }], { duration: SLIDE_MS, easing: 'ease-out' })
      .finished.then(done, done);
  }

  private sheet(): HTMLDialogElement | null {
    return this.host.nativeElement.closest('dialog');
  }
}
