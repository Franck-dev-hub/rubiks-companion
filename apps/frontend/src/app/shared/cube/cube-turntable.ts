import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { FaceColours } from '../cubes/cube';
import { CubeModel } from './cube-model';
import { LayerTurn } from './layer-turn';
import { Quaternion, THREE_QUARTER, aboutAxis, between, conjugate, multiply } from './quaternion';
import { TurningCube } from './turning-cube';

// Radians the cube turns for each pixel dragged.
const DRAG_SPEED = 0.012;
const TURN_MS = 260;

// A cube in 3D, turned by hand.
@Component({
  selector: 'app-cube-turntable',
  imports: [CubeModel, TurningCube],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="cube-turntable__stage"
      (pointerdown)="onDragStart($event)"
      (pointermove)="onDrag($event)"
      (pointerup)="onDragEnd()"
      (pointercancel)="onDragEnd()"
      (dragstart)="$event.preventDefault()"
    >
      @if (layered()) {
        <app-turning-cube
          [facelets]="facelets()"
          [colours]="colours()"
          [rotation]="rotation()"
          [turn]="turn()"
          [angle]="angle()"
        />
      } @else {
        <app-cube-model [facelets]="facelets()" [colours]="colours()" [rotation]="rotation()" />
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .cube-turntable__stage {
      cursor: grab;
      touch-action: none;
      /* Selected, the stickers would be dragged as an image, and the cube would stay still. */
      -webkit-user-select: none;
      user-select: none;
    }
  `,
})
export class CubeTurntable {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);
  // One drawing at rest and on the way: swapping the two makes the cube jump.
  readonly layered = input(false);
  readonly turn = input<LayerTurn | null>(null);
  readonly angle = input(0);
  protected readonly rotation = signal<Quaternion>(THREE_QUARTER);
  private dragFrom: { x: number; y: number } | null = null;
  private frame = 0;
  // Where the turn under way ends.
  private target: Quaternion | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  // About the cube's own upright axes, so three faces stay in sight after each turn.
  quarterTurn(axis: 'x' | 'y', quarters: number): void {
    this.settle();
    const from = this.rotation();
    const at = (part: number): Quaternion =>
      multiply(
        multiply(
          multiply(THREE_QUARTER, aboutAxis(axis, (quarters * part * Math.PI) / 2)),
          conjugate(THREE_QUARTER),
        ),
        from,
      );
    this.animate(at, at(1));
  }

  // The shortest way back to the first view.
  reset(): void {
    this.settle();
    const from = this.rotation();
    this.animate((part) => between(from, THREE_QUARTER, part), THREE_QUARTER);
  }

  private animate(at: (part: number) => Quaternion, target: Quaternion): void {
    this.target = target;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.settle();

      return;
    }
    let startedAt: number | null = null;
    const tick = (now: number): void => {
      startedAt ??= now;
      const part = Math.min(1, (now - startedAt) / TURN_MS);
      if (part === 1) {
        this.settle();

        return;
      }
      this.rotation.set(at(part * part * (3 - 2 * part)));
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private settle(): void {
    cancelAnimationFrame(this.frame);
    if (this.target !== null) {
      this.rotation.set(this.target);
      this.target = null;
    }
  }

  protected onDragStart(event: PointerEvent): void {
    this.settle();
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
