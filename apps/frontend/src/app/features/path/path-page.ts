import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { PathPace } from './pace/path-pace';
import { PathStart } from './path-start';
import { PathService } from './path.service';

// The home of the path: a first question, then the times. A beginner goes on to their steps.
@Component({
  selector: 'app-path-page',
  imports: [PathPace, PathStart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ready()) {
      <div class="path-page">
        @switch (path.kind()) {
          @case (null) {
            <app-path-start (chosen)="path.kind.set($event)" />
          }
          @case ('solver') {
            <app-path-pace />
          }
        }
      </div>
    }
  `,
  styleUrl: './path-page.scss',
})
export class PathPage {
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  protected readonly path = inject(PathService);
  protected readonly ready = signal(false);

  constructor() {
    void Promise.all([this.path.load(), inject(SolvesService).load()]).then(() =>
      this.ready.set(true),
    );
    effect(() => {
      if (this.path.kind() !== 'beginner') {
        return;
      }
      if (this.path.step() === null) {
        this.path.kind.set('solver');
      } else {
        void this.router.navigate(['/', this.language.language(), 'path', 'beginner'], {
          replaceUrl: true,
        });
      }
    });
  }
}
