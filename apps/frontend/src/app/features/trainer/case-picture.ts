import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { CubeFace } from '../../shared/cubes/cube';
import { AlgorithmSet, TrainerCase, lookOf } from '../../shared/training/algorithm-sets';
import { FACE_FILLS, IGNORED } from '../../shared/training/case-fills';
import { LastLayer, caseOf } from '../../shared/training/last-layer';
import { SlotPicture } from './slot-picture';

interface Tile {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
}

const OFF = 'var(--sticker-off)';
const CELL = 9;

@Component({
  selector: 'app-case-picture',
  imports: [SlotPicture],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (fromAbove()) {
      <svg class="case-picture" viewBox="0 0 36 36" role="img" [attr.aria-label]="label()">
        <rect width="36" height="36" rx="4" fill="var(--color-cube-body)" />
        @for (tile of tiles(); track $index) {
          <rect
            [attr.x]="tile.x"
            [attr.y]="tile.y"
            [attr.width]="tile.width"
            [attr.height]="tile.height"
            rx="1"
            [style.fill]="tile.fill"
          />
        }
      </svg>
    } @else {
      <app-slot-picture [algorithm]="algorithm()" [look]="look()" [label]="label()" />
    }
  `,
  styles: `
    .case-picture {
      display: block;
      width: 100%;
      height: auto;
    }
  `,
})
export class CasePicture {
  readonly trainerCase = input.required<TrainerCase>();
  readonly set = input.required<AlgorithmSet>();
  readonly label = input.required<string>();

  protected readonly algorithm = computed(() => this.trainerCase().algorithms[0]);
  protected readonly look = computed(() => lookOf(this.set(), this.trainerCase()));
  protected readonly fromAbove = computed(
    () => this.look() === 'permutation' || this.look() === 'orientation',
  );
  private readonly layer = signal<LastLayer | null>(null);

  protected readonly tiles = computed(() => {
    const layer = this.layer();
    if (layer === null) {
      return [];
    }
    const fill = (face: CubeFace, corner: boolean): string => {
      if (corner && this.trainerCase().edgesOnly) {
        return IGNORED;
      }
      if (corner && face === 'U' && this.trainerCase().turnedLater) {
        return IGNORED;
      }
      if (this.look() === 'orientation') {
        return face === 'U' ? FACE_FILLS.U : OFF;
      }

      return FACE_FILLS[face];
    };
    const tiles: Tile[] = [];
    for (const [index, face] of layer.top.entries()) {
      const [row, column] = [Math.floor(index / 3), index % 3];
      tiles.push({
        x: 5 + column * CELL,
        y: 5 + row * CELL,
        width: 8,
        height: 8,
        fill: fill(face, row !== 1 && column !== 1),
      });
    }
    for (const index of [0, 1, 2]) {
      const offset = 5 + index * CELL;
      const corner = index !== 1;
      tiles.push(
        { x: offset, y: 1, width: 8, height: 3, fill: fill(layer.back[index], corner) },
        { x: offset, y: 32, width: 8, height: 3, fill: fill(layer.front[index], corner) },
        { x: 1, y: offset, width: 3, height: 8, fill: fill(layer.left[index], corner) },
        { x: 32, y: offset, width: 3, height: 8, fill: fill(layer.right[index], corner) },
      );
    }

    return tiles;
  });

  constructor() {
    effect(() => {
      if (!this.fromAbove()) {
        return;
      }
      const algorithm = this.algorithm();
      void caseOf(algorithm).then((layer) => {
        if (algorithm === this.algorithm()) {
          this.layer.set(layer);
        }
      });
    });
  }
}
