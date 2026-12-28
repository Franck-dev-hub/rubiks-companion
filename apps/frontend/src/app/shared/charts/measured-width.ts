import { DestroyRef, ElementRef, Signal, afterNextRender, inject, signal } from '@angular/core';

// The width of the host, so a chart draws at its real size and its text is never stretched.
export function measuredWidth(): Signal<number> {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const destroyRef = inject(DestroyRef);
  const width = signal(320);
  afterNextRender(() => {
    // jsdom has none, and lays nothing out.
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width > 0) {
        width.set(Math.round(contentRect.width));
      }
    });
    observer.observe(host);
    destroyRef.onDestroy(() => observer.disconnect());
  });

  return width.asReadonly();
}
