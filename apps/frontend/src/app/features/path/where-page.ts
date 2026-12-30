import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconChevronLeft } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { LanguageService } from '../../core/i18n/language.service';
import { Icon } from '../../shared/ui/icon/icon';
import { PathStill } from './path-still';
import { PATH_STEPS, StepId } from './path-steps';
import { PathService } from './path.service';

// A cube that does not look like the picture: the user says what they hold, and starts from there.
@Component({
  selector: 'app-where-page',
  imports: [AppLinkPipe, Icon, PathStill, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="where-page">
      <a class="where-page__back" [routerLink]="'/path/beginner' | appLink">
        <app-icon class="where-page__back-icon" [icon]="backIcon" />
        {{ 'path.title' | transloco }}
      </a>
      <h1 class="where-page__title">{{ 'path.where.title' | transloco }}</h1>
      <p class="where-page__advice">{{ 'path.where.advice' | transloco }}</p>
      <div class="where-page__choices">
        @for (choice of choices; track choice.id) {
          <button class="where-page__choice" type="button" (click)="pick(choice.id)">
            <app-path-still class="where-page__cube" [scene]="choice.start" />
            {{ 'path.where.' + choice.id | transloco }}
          </button>
        }
      </div>
      <button class="where-page__quiet" type="button" (click)="solve()">
        {{ 'path.where.solver' | transloco }}
      </button>
    </div>
    <!-- Keys built at run time, for the key check. -->
    <!-- t(path.where.cross, path.where.corners, path.where.edges, path.where.yellow-cross) -->
    <!-- t(path.where.yellow-edges, path.where.yellow-corners) -->
  `,
  styleUrl: './where-page.scss',
})
export class WherePage {
  private readonly path = inject(PathService);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);

  protected readonly backIcon = IconChevronLeft;
  // The first two steps need no cube in a given state, and the last two look alike.
  protected readonly choices = PATH_STEPS.slice(2, -1);

  protected pick(id: StepId): void {
    this.path.goTo(PATH_STEPS.findIndex((step) => step.id === id));
    this.open('path', 'beginner');
  }

  protected solve(): void {
    this.path.kind.set('solver');
    this.open('path');
  }

  private open(...page: string[]): void {
    void this.router.navigate(['/', this.language.language(), ...page]);
  }
}
