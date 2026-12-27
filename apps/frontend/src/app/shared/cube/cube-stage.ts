import { Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { FaceColours } from '../cubes/cube';
import { TimerSettingsService } from '../../core/timer-settings.service';
import { CubeModel } from './cube-model';
import { CubeNet } from './cube-net';
import { Quaternion, aboutAxis, multiply } from './quaternion';
import { SmartCubeService } from './smart-cube.service';

// A three-quarter view, with the top, front and right faces in sight.
const THREE_QUARTER = multiply(aboutAxis('x', 0.5), aboutAxis('y', -0.65));
// Radians the cube turns for each pixel dragged.
const DRAG_SPEED = 0.012;

// The connected cube, flat or in 3D: turned by its gyroscope, or by hand without one.
@Component({
  selector: 'app-cube-stage',
  imports: [TranslocoPipe, CubeModel, CubeNet],
  templateUrl: './cube-stage.html',
  styleUrl: './cube-stage.scss',
})
export class CubeStage {
  readonly colours = input<FaceColours | null>(null);
  protected readonly cube = inject(SmartCubeService);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly gyroOn = signal(true);
  private readonly turnedByHand = signal<Quaternion>(THREE_QUARTER);
  private dragFrom: { x: number; y: number } | null = null;
  protected readonly following = computed(() => this.gyroOn() && this.cube.orientation() !== null);
  protected readonly rotation = computed(() =>
    this.following() ? (this.cube.orientation() ?? THREE_QUARTER) : this.turnedByHand(),
  );

  protected onDragStart(event: PointerEvent): void {
    if (this.following()) {
      return;
    }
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
    this.turnedByHand.update((rotation) =>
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
