import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Result } from '../../../shared/solves/solve-time';
import { AVERAGE_OF, roundTime } from './pace-goals';

// The last solves against the time to beat: the lower the dot, the faster.
@Component({
  selector: 'app-pace-solves',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="pace-solves">
      <figcaption class="pace-solves__caption">
        {{ 'path.pace.last' | transloco }}
        <span class="pace-solves__count">{{
          'path.pace.under' | transloco: { count: under(), total: last().length, goal: goalText() }
        }}</span>
      </figcaption>
      <div class="pace-solves__plot" aria-hidden="true">
        <span class="pace-solves__goal" [style.top.%]="chart().goal">{{ goalText() }}</span>
        @for (dot of chart().dots; track $index) {
          <span
            class="pace-solves__dot"
            [class.pace-solves__dot--under]="dot.under"
            [class.pace-solves__dot--dnf]="dot.dnf"
            [style.left.%]="dot.x"
            [style.top.%]="dot.y"
          ></span>
        }
      </div>
    </figure>
  `,
  styleUrl: './pace-solves.scss',
})
export class PaceSolves {
  readonly last = input.required<readonly Result[]>();
  readonly goal = input.required<number>();

  protected readonly goalText = computed(() => roundTime(this.goal()));
  protected readonly under = computed(
    () => this.last().filter((time) => time !== 'DNF' && time < this.goal()).length,
  );
  protected readonly chart = computed(() => {
    const [last, goal] = [this.last(), this.goal()];
    const times = [goal, ...last.filter((time) => time !== 'DNF')];
    const [low, high] = [Math.min(...times), Math.max(...times)];
    // The slowest at the top, a DNF above it.
    const at = (time: number): number =>
      high === low ? 50 : 12 + ((high - time) / (high - low)) * 80;

    return {
      goal: at(goal),
      dots: last.map((time, index) => ({
        x: ((index + 0.5) / AVERAGE_OF) * 100,
        y: time === 'DNF' ? 0 : at(time),
        under: time !== 'DNF' && time < goal,
        dnf: time === 'DNF',
      })),
    };
  });
}
