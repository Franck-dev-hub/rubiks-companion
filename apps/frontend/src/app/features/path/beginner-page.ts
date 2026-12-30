import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LanguageService } from '../../core/i18n/language.service';
import { BeginnerStep } from './beginner-step';
import { PathService } from './path.service';

// The steps to a first cube, open where the user left them.
@Component({
  selector: 'app-beginner-page',
  imports: [BeginnerStep],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (ready() && path.step() !== null) {
      <div class="path-page">
        <app-beginner-step />
      </div>
    }
  `,
  styleUrl: './path-page.scss',
})
export class BeginnerPage {
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  protected readonly path = inject(PathService);
  protected readonly ready = signal(false);

  constructor() {
    // Done once already: opened again, it starts over.
    if (this.path.step() === null) {
      this.path.goTo(0);
    }
    void this.path.load().then(() => this.ready.set(true));
    effect(() => {
      if (this.path.step() === null) {
        // Replaced: going back from there would start the steps over.
        void this.router.navigate(['/', this.language.language(), 'path', 'first-cube'], {
          replaceUrl: true,
        });
      }
    });
  }
}
