import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaceColours } from '../cubes/cube';
import { faceFill } from '../cubes/colour';
import { FACES } from './cube-model';
import { STICKERS } from './facelets';
import { Axis, LayerTurn } from './layer-turn';
import { Quaternion, cssMatrix } from './quaternion';

const AXES: readonly Axis[] = ['x', 'y', 'z'];
const WHOLE: Pick<LayerTurn, 'axis' | 'layers'> = { axis: 'x', layers: [] };
// Squares across each axis, to close the two halves of a cut cube.
const CUT_PLACES: Record<Axis, string> = {
  x: 'rotateY(90deg)',
  y: 'rotateX(90deg)',
  z: '',
};

// The same cube as CubeModel, with layers that turn.
@Component({
  selector: 'app-turning-cube',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cube-model', 'aria-hidden': 'true' },
  template: `
    <div class="turning-cube__body" [style.transform]="transform()">
      @for (half of halves(); track half.moving) {
        <div class="turning-cube__half" [style.transform]="half.moving ? turned() : null">
          @for (cut of half.cuts; track cut) {
            <span class="turning-cube__cut" [style.transform]="cut"></span>
          }
          @for (sticker of half.stickers; track sticker.index) {
            <span class="turning-cube__cell" [style.transform]="sticker.place">
              <span class="turning-cube__sticker" [style.background]="sticker.fill"></span>
            </span>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './turning-cube.scss',
})
export class TurningCube {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);
  readonly rotation = input.required<Quaternion>();
  // Null while the cube is whole.
  readonly turn = input<LayerTurn | null>(null);
  // How far the layer has gone, from 0 to 1.
  readonly angle = input(0);

  protected readonly transform = computed(() => cssMatrix(this.rotation()));
  protected readonly turned = computed(() => {
    const turn = this.turn();

    return turn === null
      ? null
      : `rotate${turn.axis.toUpperCase()}(${turn.quarters * 90 * this.angle()}deg)`;
  });
  protected readonly halves = computed(() => {
    const { axis, layers } = this.turn() ?? WHOLE;
    const along = AXES.indexOf(axis);
    const cuts = [-0.5, 0.5]
      .filter((cut) => layers.includes(cut - 0.5) !== layers.includes(cut + 0.5))
      .map((cut) => `${CUT_PLACES[axis]} translateZ(calc(var(--cell) * ${cut}))`);
    const stickers = STICKERS.map(({ position }, index) => {
      const { face, place } = FACES[Math.floor(index / 9)];
      const [column, row] = [(index % 3) - 1, (Math.floor(index / 3) % 3) - 1];

      return {
        index,
        moving: layers.includes(position[along]),
        fill: faceFill('333', this.colours(), this.facelets()[index] ?? face),
        place: `${place} translate3d(calc(var(--cell) * ${column}), calc(var(--cell) * ${row}), calc(var(--cell) * 1.5))`,
      };
    });

    return [false, true].map((moving) => ({
      moving,
      cuts,
      stickers: stickers.filter((sticker) => sticker.moving === moving),
    }));
  });
}
