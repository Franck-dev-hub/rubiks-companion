import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IconCheck } from '@tabler/icons-angular';
import { Icon } from '../../shared/ui/icon/icon';
import { PagePlayer } from './page-player';

// What to do, one line each: the current one stands out, the done ones are ticked.
@Component({
  selector: 'app-page-rows',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="page-rows">
      @for (row of player.rows(); track $index) {
        @let index = $index;
        @let current = player.current();
        @let on = current?.row === index;
        @let done = current !== null && index < current.row;
        <li
          class="page-rows__row"
          [class.page-rows__row--on]="on"
          [class.page-rows__row--done]="done"
          [attr.aria-current]="on ? 'step' : null"
        >
          <button class="page-rows__what" type="button" (click)="player.playRow(index)">
            <span class="page-rows__number">
              @if (done) {
                <app-icon class="page-rows__check" [icon]="checkIcon" />
              } @else {
                {{ index + 1 }}
              }
            </span>
            <span>
              {{ row.label }}
              @if (row.part && row.part.times > 1) {
                <span class="page-rows__times">{{
                  on ? current!.round + ' / ' + row.part.times : 'x' + row.part.times
                }}</span>
              }
            </span>
          </button>
          @if (row.part; as part) {
            <span class="page-rows__moves">
              @for (move of part.moves; track $index) {
                <button
                  class="page-rows__move"
                  type="button"
                  [class.page-rows__move--on]="on && $index === player.move()"
                  (click)="player.playMove(index, $index)"
                >
                  {{ move }}
                </button>
              }
            </span>
          }
        </li>
      }
    </ol>
  `,
  styleUrl: './page-rows.scss',
})
export class PageRows {
  protected readonly player = inject(PagePlayer);
  protected readonly checkIcon = IconCheck;
}
