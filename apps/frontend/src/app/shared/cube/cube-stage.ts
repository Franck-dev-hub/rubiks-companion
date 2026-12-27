import { Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { FaceColours } from '../cubes/cube';
import { TimerSettingsService } from '../../core/timer-settings.service';
import { CubeModel } from './cube-model';
import { CubeNet } from './cube-net';
import { CubeTurntable } from './cube-turntable';
import { SmartCubeService } from './smart-cube.service';

// The connected cube, flat or in 3D: turned by its gyroscope, or by hand without one.
@Component({
  selector: 'app-cube-stage',
  imports: [TranslocoPipe, CubeModel, CubeNet, CubeTurntable],
  templateUrl: './cube-stage.html',
  styleUrl: './cube-stage.scss',
})
export class CubeStage {
  readonly colours = input<FaceColours | null>(null);
  protected readonly cube = inject(SmartCubeService);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly gyroOn = signal(true);
  // Null without a gyroscope, or with it off: the cube turns by hand.
  protected readonly orientation = computed(() => (this.gyroOn() ? this.cube.orientation() : null));
}
