import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

// The tab exists from stage 4 so the bar keeps three tabs: the dashboard comes at stage 6.
@Component({
  selector: 'app-stats-page',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stats-page">
      <h1 class="stats-page__title">{{ 'stats.title' | transloco }}</h1>
      <div class="stats-page__soon">
        <span class="stats-page__icon">
          <svg
            class="stats-page__icon-image"
            aria-hidden="true"
            viewBox="0 0 22 22"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 18h16" />
            <path d="M5 14l4-5 4 3 5-7" />
          </svg>
        </span>
        <p class="stats-page__heading">{{ 'stats.soonTitle' | transloco }}</p>
      </div>
    </section>
  `,
  styles: `
    .stats-page {
      display: flex;
      flex-direction: column;
      max-width: 40rem;
      min-height: calc(
        100dvh - var(--top-height) - var(--nav-height) - env(safe-area-inset-bottom)
      );
      margin: 0 auto;
      padding: calc(var(--page-inset) + 24px) 20px 24px;
      box-sizing: border-box;
    }

    .stats-page__title {
      margin: 0;
      font-size: 30px;
      font-weight: 740;
      font-stretch: 85%;
    }

    .stats-page__soon {
      display: flex;
      flex: 1;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      padding: 0 20px;
      text-align: center;
    }

    .stats-page__icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 72px;
      border-radius: 22px;
      background: var(--color-surface);
      color: var(--color-muted);
    }

    .stats-page__icon-image {
      width: 36px;
      height: 36px;
    }

    .stats-page__heading {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
    }
  `,
})
export class StatsPage {}
