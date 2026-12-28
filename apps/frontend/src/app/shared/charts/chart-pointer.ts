import { Directive, ElementRef, inject, output } from '@angular/core';

export interface ChartPoint {
  x: number;
  y: number;
}

// Where the mouse or the finger is on a chart. A tap keeps its place until the next one elsewhere.
@Directive({
  selector: '[appChartPointer]',
  host: {
    '[style.touch-action]': '"pan-y"',
    '(pointerdown)': 'point($event)',
    '(pointermove)': 'point($event)',
    '(pointerleave)': 'leave($event)',
    '(document:pointerdown)': 'tapElsewhere($event)',
  },
})
export class ChartPointer {
  private readonly host = inject<ElementRef<Element>>(ElementRef).nativeElement;

  readonly pointed = output<ChartPoint | null>();

  protected point(event: PointerEvent): void {
    const { left, top } = this.host.getBoundingClientRect();
    this.pointed.emit({ x: event.clientX - left, y: event.clientY - top });
  }

  protected leave(event: PointerEvent): void {
    if (event.pointerType !== 'touch') {
      this.pointed.emit(null);
    }
  }

  protected tapElsewhere(event: Event): void {
    if (!this.host.contains(event.target as Node)) {
      this.pointed.emit(null);
    }
  }
}
