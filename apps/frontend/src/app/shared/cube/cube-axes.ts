import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Quaternion, conjugate, multiply } from './quaternion';

const HALF = 36;
const LABEL_AT = 46;

const AXES = [
  { name: 'x', along: { x: 1, y: 0, z: 0 }, colour: 'var(--sticker-red)' },
  { name: 'y', along: { x: 0, y: 1, z: 0 }, colour: 'var(--sticker-green)' },
  { name: 'z', along: { x: 0, y: 0, z: 1 }, colour: 'var(--sticker-blue)' },
];

// The three axes a whole cube turns about, seen as the cube is.
// No arrow at their ends: which end is positive changes from one trade to the next.
@Component({
  selector: 'app-cube-axes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <svg class="cube-axes" viewBox="-54 -54 108 108">
      @for (axis of axes(); track axis.name) {
        <line
          class="cube-axes__line"
          [style.stroke]="axis.colour"
          [attr.x1]="-axis.end.x"
          [attr.y1]="-axis.end.y"
          [attr.x2]="axis.end.x"
          [attr.y2]="axis.end.y"
        />
        <text class="cube-axes__name" [attr.x]="axis.label.x" [attr.y]="axis.label.y">
          {{ axis.name }}
        </text>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    .cube-axes {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }

    .cube-axes__line {
      stroke-linecap: round;
      stroke-width: 3;
    }

    .cube-axes__name {
      dominant-baseline: central;
      fill: var(--color-ink);
      font-size: 15px;
      font-weight: 700;
      text-anchor: middle;
    }
  `,
})
export class CubeAxes {
  readonly rotation = input.required<Quaternion>();

  // The farthest first: the nearest is drawn over it.
  protected readonly axes = computed(() => {
    const rotation = this.rotation();

    return AXES.map(({ name, along, colour }) => {
      const { x, y, z } = multiply(multiply(rotation, { ...along, w: 0 }), conjugate(rotation));

      // The page counts y downwards.
      return {
        name,
        colour,
        depth: z,
        end: { x: x * HALF, y: -y * HALF },
        label: labelOf(x, -y),
      };
    }).sort((a, b) => a.depth - b.depth);
  });
}

// Beyond the end of the line. Beside it, for an axis that points at the user.
function labelOf(x: number, y: number): { x: number; y: number } {
  const flat = Math.hypot(x, y);
  const reach = HALF * flat + LABEL_AT - HALF;

  return flat < 0.01 ? { x: 0, y: -reach } : { x: (x / flat) * reach, y: (y / flat) * reach };
}
