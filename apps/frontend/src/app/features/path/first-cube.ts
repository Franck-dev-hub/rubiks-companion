import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { CubeModel } from '../../shared/cube/cube-model';
import { FRONT_VIEW } from '../../shared/cube/quaternion';
import { SOLVED_FACELETS } from '../../shared/cube/facelets';
import { FACE_FILLS } from '../../shared/training/case-fills';
import { SolvingMethodService } from '../../shared/training/solving-method.service';
import { PATH_STEPS } from './path-steps';
import { PathService } from './path.service';

// A cube scrambled again starts at the white cross.
const AGAIN = PATH_STEPS.findIndex(({ id }) => id === 'cross');

@Component({
  selector: 'app-first-cube',
  imports: [CubeModel, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="first-cube">
      <div class="first-cube__middle">
        <app-cube-model
          class="first-cube__cube"
          [facelets]="solved"
          [colours]="colours"
          [rotation]="view"
        />
        <h1 class="first-cube__title">{{ 'path.first.title' | transloco }}</h1>
        <p class="first-cube__text">{{ 'path.first.text' | transloco }}</p>
      </div>
      <div class="first-cube__actions">
        <button class="first-cube__next" type="button" (click)="open('timer')">
          {{ 'path.first.time' | transloco }}
        </button>
        <button class="first-cube__quiet" type="button" (click)="again()">
          {{ 'path.first.again' | transloco }}
        </button>
        <button class="first-cube__quiet" type="button" (click)="back()">
          {{ 'path.nav.back' | transloco }}
        </button>
      </div>
    </div>
  `,
  styleUrl: './first-cube.scss',
})
export class FirstCube {
  private readonly path = inject(PathService);
  private readonly method = inject(SolvingMethodService).method;
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);

  protected readonly solved = SOLVED_FACELETS;
  protected readonly colours = FACE_FILLS;
  protected readonly view = FRONT_VIEW;

  constructor() {
    if (this.path.step() !== null) {
      this.open('path');

      return;
    }
    // From now on, the home of the path is their times.
    this.path.kind.set('solver');
    // The path taught them layer by layer.
    this.method.update((method) => method ?? 'lbl');
  }

  protected again(): void {
    this.path.goTo(AGAIN);
    this.open('path', 'beginner');
  }

  protected back(): void {
    this.path.back();
    this.open('path', 'beginner');
  }

  protected open(...page: string[]): void {
    void this.router.navigate(['/', this.language.language(), ...page]);
  }
}
