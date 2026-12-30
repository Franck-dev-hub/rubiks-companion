import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubeModel } from '../../shared/cube/cube-model';
import { FRONT_VIEW } from '../../shared/cube/quaternion';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { FACE_FILLS } from '../../shared/training/case-fills';
import { PathKind } from './path.service';

const MIXED = "R U F' L D2 B R' U2 F L' D B2 U' R2 F".split(' ').reduce(turn, SOLVED_FACELETS);

@Component({
  selector: 'app-path-start',
  imports: [CubeModel, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="path-start__title">{{ 'path.start.title' | transloco }}</h1>
    <div class="path-start__choices">
      @for (choice of choices; track choice.kind) {
        <button class="path-start__choice" type="button" (click)="chosen.emit(choice.kind)">
          <app-cube-model
            class="path-start__cube"
            [facelets]="choice.cube"
            [colours]="colours"
            [rotation]="view"
          />
          <span class="path-start__text">
            <span class="path-start__name">{{
              'path.start.' + choice.kind + '.name' | transloco
            }}</span>
            <span class="path-start__detail">{{
              'path.start.' + choice.kind + '.detail' | transloco
            }}</span>
          </span>
        </button>
      }
    </div>
    <!-- Keys built at run time, for the key check. -->
    <!-- t(path.start.beginner.name, path.start.beginner.detail) -->
    <!-- t(path.start.solver.name, path.start.solver.detail) -->
  `,
  styleUrl: './path-start.scss',
})
export class PathStart {
  readonly chosen = output<PathKind>();

  protected readonly colours = FACE_FILLS;
  protected readonly view = FRONT_VIEW;
  protected readonly choices: readonly { kind: PathKind; cube: string }[] = [
    { kind: 'beginner', cube: MIXED },
    { kind: 'solver', cube: SOLVED_FACELETS },
  ];
}
