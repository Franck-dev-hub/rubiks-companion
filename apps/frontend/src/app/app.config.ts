import { ApplicationConfig } from '@angular/core';
import { routes } from './app.routes';
import { provideCore } from './core/core.providers';
import { PROJECT_SETTINGS } from './core/settings/project-settings';
import { TRAINING_VIEW } from './core/training-view';

export const appConfig: ApplicationConfig = {
  providers: [
    provideCore(routes),
    {
      provide: PROJECT_SETTINGS,
      useValue: () =>
        import('./features/settings/solves-section').then((section) => section.SolvesSection),
    },
    {
      provide: TRAINING_VIEW,
      useValue: () =>
        import('./features/trainer/training-stats/training-view').then(
          ({ trainingView }) => trainingView,
        ),
    },
  ],
};
