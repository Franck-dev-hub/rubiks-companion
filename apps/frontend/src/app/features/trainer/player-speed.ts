import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

// How fast a case is played, folded: it is chosen once, then kept.
@Component({
  selector: 'app-player-speed',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let label = 'trainer.player.speed' | transloco;
    <details #fold class="player-speed">
      <summary
        #head
        class="player-speed__head"
        [class.player-speed__head--changed]="speed() !== 1"
        [attr.aria-label]="label + ', x' + speed()"
        [title]="label"
      >
        x{{ speed() }}
      </summary>
      <div class="player-speed__choice" role="group" [attr.aria-label]="label">
        @for (each of speeds; track each) {
          <button
            class="player-speed__option"
            type="button"
            [class.player-speed__option--on]="each === speed()"
            [attr.aria-pressed]="each === speed()"
            (click)="speed.set(each); fold.open = false; head.focus()"
          >
            x{{ each }}
          </button>
        }
      </div>
    </details>
  `,
  styleUrl: './player-speed.scss',
})
export class PlayerSpeed {
  readonly speed = model.required<Speed>();

  protected readonly speeds = SPEEDS;
}
