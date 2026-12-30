import { ChangeDetectionStrategy, Component, input, resource } from '@angular/core';
import { CubeModel } from '../../shared/cube/cube-model';
import { FRONT_VIEW } from '../../shared/cube/quaternion';
import { FACE_FILLS } from '../../shared/training/case-fills';
import { statesOf } from '../../shared/training/case-start';
import { Scene, shownIn } from './path-steps';

// The cube of a scene once its moves are done, or before them. It does not turn.
@Component({
  selector: 'app-path-still',
  imports: [CubeModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (facelets.value(); as facelets) {
      <app-cube-model [facelets]="facelets" [colours]="colours" [rotation]="view" />
    }
  `,
  styles: `
    /* Its place is kept while cubing.js loads. */
    :host {
      display: block;
      aspect-ratio: 6 / 5;
    }
  `,
})
export class PathStill {
  readonly scene = input.required<Scene>();
  readonly start = input(false);

  protected readonly view = FRONT_VIEW;
  protected readonly colours = FACE_FILLS;
  protected readonly facelets = resource({
    params: () => ({ scene: this.scene(), start: this.start() }),
    loader: async ({ params: { scene, start } }) => {
      const states = await statesOf(scene.moves.join(' '), scene.goal);

      return shownIn(scene, states[start ? 0 : states.length - 1]);
    },
  });
}
