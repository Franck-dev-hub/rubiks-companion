import { Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { FaceColours } from '../cubes/cube';
import { CubeModel } from './cube-model';
import { CubeNet } from './cube-net';
import { CUBE_SOLVER } from './cube-pattern';
import { Quaternion, aboutAxis, multiply } from './quaternion';
import { SmartCubeService } from './smart-cube.service';
import { TimerSettingsService } from '../timer/timer-settings.service';

// A three-quarter view, with the top, front and right faces in sight.
const THREE_QUARTER = multiply(aboutAxis('x', 0.5), aboutAxis('y', -0.65));
// Radians the cube turns for each pixel dragged.
const DRAG_SPEED = 0.012;

// The connected cube shown large, flat or in 3D, with the shortest way back to solved.
@Component({
  selector: 'app-cube-view',
  imports: [TranslocoPipe, CubeModel, CubeNet],
  templateUrl: './cube-view.html',
  styleUrl: './cube-view.scss',
})
export class CubeView {
  readonly colours = input<FaceColours | null>(null);
  protected readonly cube = inject(SmartCubeService);
  private readonly solve = inject(CUBE_SOLVER);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly gyroOn = signal(true);
  private readonly turnedByHand = signal<Quaternion>(THREE_QUARTER);
  private dragFrom: { x: number; y: number } | null = null;
  protected readonly following = computed(() => this.gyroOn() && this.cube.orientation() !== null);
  protected readonly rotation = computed(() =>
    this.following() ? (this.cube.orientation() ?? THREE_QUARTER) : this.turnedByHand(),
  );
  // A solution holds only for the state it was worked out from.
  private readonly solution = signal<{ facelets: string; moves: string[] | null } | null>(null);
  protected readonly shown = computed(() => {
    const solution = this.solution();

    return solution?.facelets === this.cube.facelets() ? solution : null;
  });
  protected readonly solving = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async findSolution(): Promise<void> {
    const facelets = this.cube.facelets();
    this.solving.set(true);
    try {
      this.solution.set({ facelets, moves: await this.solve(facelets) });
    } catch {
      this.solution.set({ facelets, moves: null });
    } finally {
      this.solving.set(false);
    }
  }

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

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
