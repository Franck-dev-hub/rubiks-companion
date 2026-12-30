import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconRotate, IconRotateClockwise } from '@tabler/icons-angular';
import { Icon } from '../../shared/ui/icon/icon';

// The faces, then the whole cube, which turns as one of them does.
const GROUPS = [
  { key: 'faces', letters: ['R', 'L', 'U', 'D', 'F', 'B'] },
  { key: 'cube', letters: ['x', 'y', 'z'] },
];

// The letters of the faces and of the whole cube, one line for each way round: touched, each one turns the cube.
@Component({
  selector: 'app-turn-pad',
  imports: [Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (group of groups; track group.key) {
      <table class="turn-pad" [class.turn-pad--cube]="group.key === 'cube'">
        <caption class="turn-pad__caption">
          {{
            'path.pad.' + group.key | transloco
          }}
        </caption>
        <thead>
          <tr>
            <td></td>
            @for (face of group.letters; track face) {
              <th class="turn-pad__face" scope="col">{{ 'path.faces.' + face | transloco }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (way of ways; track way.key) {
            @let name = 'path.ways.' + way.key | transloco;
            <tr>
              <th class="turn-pad__way" scope="row" [title]="name">
                <app-icon class="turn-pad__icon" [icon]="way.icon" />
                <span class="turn-pad__way-name">{{ name }}</span>
              </th>
              @for (face of group.letters; track face) {
                @let move = face + way.sign;
                <td>
                  <button
                    class="turn-pad__move"
                    type="button"
                    [class.turn-pad__move--on]="last() === move"
                    (click)="press(move)"
                  >
                    {{ move }}
                  </button>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    }
    <!-- Keys built at run time, for the key check. -->
    <!-- t(path.faces.R, path.faces.L, path.faces.U, path.faces.D, path.faces.F, path.faces.B) -->
    <!-- t(path.faces.x, path.faces.y, path.faces.z, path.pad.faces, path.pad.cube) -->
    <!-- t(path.ways.clockwise, path.ways.anticlockwise) -->
  `,
  styleUrl: './turn-pad.scss',
})
export class TurnPad {
  readonly pressed = output<string>();

  protected readonly groups = GROUPS;
  protected readonly ways = [
    { key: 'clockwise', sign: '', icon: IconRotateClockwise },
    { key: 'anticlockwise', sign: "'", icon: IconRotate },
  ];
  protected readonly last = signal<string | null>(null);

  // For the parent, once the cube is solved again.
  clear(): void {
    this.last.set(null);
  }

  protected press(move: string): void {
    this.last.set(move);
    this.pressed.emit(move);
  }
}
