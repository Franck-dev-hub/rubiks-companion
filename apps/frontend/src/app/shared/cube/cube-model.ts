import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaceColours } from '../cubes/cube';
import { faceFill } from '../cubes/colour';
import { Quaternion, cssMatrix } from './quaternion';

// Each face turned out from the centre so its stickers read in Kociemba's order, seen from outside.
export const FACES = [
  { face: 'U', place: 'rotateX(90deg)' },
  { face: 'R', place: 'rotateY(90deg)' },
  { face: 'F', place: '' },
  { face: 'D', place: 'rotateX(-90deg)' },
  { face: 'L', place: 'rotateY(-90deg)' },
  { face: 'B', place: 'rotateY(180deg)' },
];

@Component({
  selector: 'app-cube-model',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cube-model', 'aria-hidden': 'true' },
  template: `
    <div class="cube-model__body" [style.transform]="transform()">
      @for (face of faces(); track face.face) {
        <span
          class="cube-model__core"
          [style.transform]="face.place + ' translateZ(calc(var(--half) * 0.98))'"
        ></span>
        <div class="cube-model__face" [style.transform]="face.place + ' translateZ(var(--half))'">
          @for (fill of face.fills; track $index) {
            <span class="cube-model__sticker" [style.background]="fill"></span>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './cube-model.scss',
})
export class CubeModel {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);
  // Unturned, the green front faces the user.
  readonly rotation = input.required<Quaternion>();

  protected readonly transform = computed(() => cssMatrix(this.rotation()));
  protected readonly faces = computed(() =>
    FACES.map(({ face, place }, index) => ({
      face,
      place,
      fills: [...this.facelets().slice(index * 9, index * 9 + 9)].map((sticker) =>
        faceFill('333', this.colours(), sticker),
      ),
    })),
  );
}
