import { Component, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubesService } from '../cubes/cubes.service';
import { CubeStage } from './cube-stage';
import { ScrambleGuide } from './scramble-guide';
import { SmartCubeService } from './smart-cube.service';

// The shortest way back to solved, followed move by move on the connected cube.
@Component({
  selector: 'app-solve-page',
  imports: [RouterLink, TranslocoPipe, CubeStage],
  providers: [ScrambleGuide],
  templateUrl: './solve-page.html',
  styleUrl: './solve-page.scss',
})
export class SolvePage {
  protected readonly cube = inject(SmartCubeService);
  protected readonly cubes = inject(CubesService);
  protected readonly guide = inject(ScrambleGuide);

  constructor() {
    // An empty scramble leads to the solved cube. A new whole state starts the way again.
    effect(() => {
      this.cube.status();
      this.cube.synced();
      untracked(() => this.guide.follow(''));
    });
  }
}
