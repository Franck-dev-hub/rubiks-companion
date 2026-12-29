import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { TablerIcon } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { Icon } from '../ui/icon/icon';

// Holds the place of a page that is not built yet, so the phone menu keeps its odd number of icons.
@Component({
  selector: 'app-soon-page',
  imports: [AppLinkPipe, Icon, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="soon-page">
      <h1 class="soon-page__title">{{ title() }}</h1>
      <div class="soon-page__soon">
        <span class="soon-page__icon">
          <app-icon class="soon-page__icon-image" [icon]="icon()" />
        </span>
        <p class="soon-page__heading">{{ 'app.soon' | transloco }}</p>
        <p class="soon-page__text">{{ text() }}</p>
        <a class="soon-page__link" [routerLink]="link() | appLink">{{ linkText() }}</a>
      </div>
    </section>
  `,
  styles: `
    .soon-page {
      display: flex;
      flex-direction: column;
      width: 100%;
      max-width: var(--content-max);
      min-height: calc(
        100dvh - var(--top-height) - var(--nav-height) - env(safe-area-inset-bottom)
      );
      margin: 0 auto;
      padding: calc(var(--page-inset) + var(--page-top)) var(--page-gutter) 16px;
      box-sizing: border-box;
    }

    .soon-page__title {
      margin: 0 4px;
      font-size: 30px;
      font-weight: 700;
      font-stretch: 85%;
    }

    .soon-page__soon {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 0 20px;
      text-align: center;
    }

    .soon-page__icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 72px;
      border-radius: var(--radius-panel);
      background: var(--tile-lone);
      color: var(--color-muted);
    }

    .soon-page__icon-image {
      width: 36px;
      height: 36px;
    }

    .soon-page__heading {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
    }

    .soon-page__text {
      max-width: 22rem;
      margin: 0;
      color: var(--color-muted);
    }

    .soon-page__link {
      align-content: center;
      min-height: 44px;
      padding: 0 18px;
      border-radius: var(--radius-control);
      background: var(--color-surface);
      color: var(--color-accent);
      font-weight: 600;
      text-decoration: none;
    }

    @media (hover: hover) {
      .soon-page__link:hover {
        text-decoration: underline;
      }
    }
  `,
})
export class SoonPage {
  readonly title = input.required<string>();
  readonly icon = input.required<TablerIcon>();
  /** What the page will bring, and the page that already holds some of it. */
  readonly text = input.required<string>();
  readonly link = input.required<string>();
  readonly linkText = input.required<string>();
}
