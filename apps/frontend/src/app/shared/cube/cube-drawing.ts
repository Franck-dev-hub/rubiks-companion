import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NO_ERRORS_SCHEMA,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';
import { faceFill } from '../cubes/colour';
import { FaceColours } from '../cubes/cube';

// The layers of the drawing, each with the place of its first sticker among the facelets.
const FACES = [
  { layer: 'top', first: 0 },
  { layer: 'right', first: 9 },
  { layer: 'front', first: 18 },
];

// The still cube. Its shapes are edited in Inkscape: keep the ids, "top-1" to "front-9", they get their colour here.
@Component({
  selector: 'app-cube-drawing',
  // Inkscape adds elements of its own when it saves.
  schemas: [NO_ERRORS_SCHEMA],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  templateUrl: './cube-drawing.svg',
  styles: `
    :host {
      display: block;
    }

    svg {
      display: block;
      width: 100%;
      height: auto;
    }
  `,
})
export class CubeDrawing {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      for (const { layer, first } of FACES) {
        for (let place = 0; place < 9; place++) {
          const sticker = host.querySelector<SVGElement>(`#${layer}-${place + 1}`);
          const face = this.facelets()[first + place];
          sticker?.style.setProperty('fill', faceFill('333', this.colours(), face));
        }
      }
    });
  }
}
