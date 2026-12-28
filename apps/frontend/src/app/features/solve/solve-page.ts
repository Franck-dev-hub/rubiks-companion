import { Component, effect, inject, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { CubesService } from '../../shared/cubes/cubes.service';
import { CubeSheet } from '../../shared/cube/cube-sheet';
import { CubeStage } from '../../shared/cube/cube-stage';
import { ScrambleGuide } from '../../shared/cube/scramble-guide';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';

// The shortest way back to solved, followed move by move on the connected cube.
@Component({
  selector: 'app-solve-page',
  imports: [AppLinkPipe, RouterLink, TranslocoPipe, CubeSheet, CubeStage],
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
