import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

const STILL = 'thumb-still';

// On a group of buttons, one of them pressed: its background glides to the next choice.
// Measured, as the choices have widths of their own. `styles/_thumb.scss` draws it.
@Directive({ selector: '[appThumb]' })
export class Thumb {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.place(false);
      const presses = new MutationObserver(() => this.place(true));
      presses.observe(this.host, {
        attributeFilter: ['aria-pressed'],
        childList: true,
        subtree: true,
      });
      destroyRef.onDestroy(() => presses.disconnect());
      // jsdom has none, and lays nothing out.
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      // A sheet that opens, a turned phone or a late font: nothing was chosen, so nothing glides.
      const sizes = new ResizeObserver(() => this.place(false));
      [this.host, ...this.host.children].forEach((each) => sizes.observe(each));
      destroyRef.onDestroy(() => sizes.disconnect());
    });
  }

  private place(glides: boolean): void {
    const pressed = this.host.querySelector<HTMLElement>('[aria-pressed="true"]');
    const [x, width] = [`${pressed?.offsetLeft ?? 0}px`, `${pressed?.offsetWidth ?? 0}px`];
    const { style, classList } = this.host;
    // The resize that follows a press asks for the same place: it must not stop the glide.
    if (
      style.getPropertyValue('--thumb-x') === x &&
      style.getPropertyValue('--thumb-width') === width
    ) {
      return;
    }
    classList.toggle(STILL, !glides);
    style.setProperty('--thumb-x', x);
    style.setProperty('--thumb-width', width);
  }
}
