import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FaceColours } from '../cubes/cube';
import { CubeModel } from './cube-model';
import { Quaternion, THREE_QUARTER, aboutAxis, multiply } from './quaternion';

// Radians the cube turns for each pixel dragged.
const DRAG_SPEED = 0.012;

// A cube in 3D, turned by hand.
@Component({
  selector: 'app-cube-turntable',
  imports: [CubeModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cube-model
      class="cube-turntable__model"
      [facelets]="facelets()"
      [colours]="colours()"
      [rotation]="rotation()"
      (pointerdown)="onDragStart($event)"
      (pointermove)="onDrag($event)"
      (pointerup)="onDragEnd()"
      (pointercancel)="onDragEnd()"
    />
  `,
  styles: `
    :host {
      display: block;
    }

    .cube-turntable__model {
      width: 100%;
      cursor: grab;
      touch-action: none;
    }
  `,
})
export class CubeTurntable {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);
  protected readonly rotation = signal<Quaternion>(THREE_QUARTER);
  private dragFrom: { x: number; y: number } | null = null;

  protected onDragStart(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragFrom = { x: event.clientX, y: event.clientY };
  }

  protected onDrag(event: PointerEvent): void {
    if (this.dragFrom === null) {
      return;
    }
    const dx = event.clientX - this.dragFrom.x;
    const dy = event.clientY - this.dragFrom.y;
    this.dragFrom = { x: event.clientX, y: event.clientY };
    this.rotation.update((rotation) =>
      multiply(
        aboutAxis('x', dy * DRAG_SPEED),
        multiply(aboutAxis('y', dx * DRAG_SPEED), rotation),
      ),
    );
  }

  protected onDragEnd(): void {
    this.dragFrom = null;
  }
}
