import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { FACE_FILLS } from '../../shared/training/case-fills';
import { startOf } from '../../shared/training/case-start';
import { focusOn } from '../../shared/training/slot-look';
import { CaseLook } from '../../shared/training/trainer-case';

const CELL = 5.4;
// Half a sticker, short of the cell's edge.
const HALF = 0.44;
const SLANT = Math.sqrt(3) / 2;
// The three faces in sight: where each starts, and its two directions on the page.
const VIEWS = [
  { offset: 0, origin: [18, 1.8], right: [SLANT, 0.5], down: [-SLANT, 0.5] },
  { offset: 9, origin: [18, 18], right: [SLANT, -0.5], down: [0, 1] },
  { offset: 18, origin: [18 - 3 * CELL * SLANT, 9.9], right: [SLANT, 0.5], down: [0, 1] },
] as const;

const TILES = VIEWS.flatMap(({ offset, origin, right, down }) =>
  Array.from({ length: 9 }, (_, index) => {
    const point = (column: number, row: number): string =>
      [0, 1]
        .map((axis) => (origin[axis] + CELL * (column * right[axis] + row * down[axis])).toFixed(2))
        .join();
    const [column, row] = [(index % 3) + 0.5, Math.floor(index / 3) + 0.5];

    return {
      index: offset + index,
      points: [
        point(column - HALF, row - HALF),
        point(column + HALF, row - HALF),
        point(column + HALF, row + HALF),
        point(column - HALF, row + HALF),
      ].join(' '),
    };
  }),
);

// A case of the first two layers, seen from its corner: only the pieces of the step keep their colours.
@Component({
  selector: 'app-slot-picture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="slot-picture" viewBox="0 0 36 36" role="img" [attr.aria-label]="label()">
      <path class="slot-picture__body" d="M18 1.4 32.4 9.7v16.6L18 34.6 3.6 26.3V9.7z" />
      @for (tile of tiles(); track tile.index) {
        <polygon [attr.points]="tile.points" [style.fill]="tile.fill" />
      }
    </svg>
  `,
  styles: `
    .slot-picture {
      display: block;
      width: 100%;
      height: auto;
    }

    .slot-picture__body {
      fill: var(--color-cube-body);
      stroke: var(--color-cube-body);
      stroke-linejoin: round;
      stroke-width: 1.4;
    }
  `,
})
export class SlotPicture {
  readonly algorithm = input.required<string>();
  readonly look = input.required<CaseLook>();
  readonly label = input.required<string>();

  private readonly facelets = signal('');
  protected readonly tiles = computed(() => {
    const shown = focusOn(this.look(), this.facelets());

    return shown === ''
      ? []
      : TILES.map((tile) => ({
          ...tile,
          fill: FACE_FILLS[shown[tile.index] as keyof typeof FACE_FILLS],
        }));
  });

  constructor() {
    effect(() => {
      const algorithm = this.algorithm();
      void startOf(algorithm).then((facelets) => {
        if (algorithm === this.algorithm()) {
          this.facelets.set(facelets);
        }
      });
    });
  }
}
