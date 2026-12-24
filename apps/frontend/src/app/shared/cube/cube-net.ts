import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FaceColours } from '../cubes/cube';
import { faceFill } from '../cubes/colour';

const FACE_ORIGINS: Record<string, [number, number]> = {
  U: [3, 0],
  R: [6, 3],
  F: [3, 3],
  D: [3, 6],
  L: [0, 3],
  B: [9, 3],
};

@Component({
  selector: 'app-cube-net',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cube-net', 'aria-hidden': 'true' },
  template: `
    <svg class="cube-net__image" viewBox="-0.1 -0.1 12.2 9.2">
      @for (sticker of stickers(); track $index) {
        <rect
          class="cube-net__sticker"
          [attr.x]="sticker.x + 0.05"
          [attr.y]="sticker.y + 0.05"
          width="0.9"
          height="0.9"
          rx="0.12"
          [style.fill]="sticker.fill"
        />
      }
    </svg>
  `,
  styles: `
    .cube-net {
      display: block;
    }

    .cube-net__image {
      display: block;
      width: 100%;
    }
  `,
})
export class CubeNet {
  readonly facelets = input.required<string>();
  readonly colours = input<FaceColours | null>(null);

  protected readonly stickers = computed(() =>
    [...this.facelets()].map((face, index) => {
      const [x, y] = FACE_ORIGINS['URFDLB'[Math.floor(index / 9)]];

      return {
        x: x + (index % 3),
        y: y + Math.floor((index % 9) / 3),
        fill: faceFill('333', this.colours(), face),
      };
    }),
  );
}
