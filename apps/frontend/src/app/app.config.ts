import { ApplicationConfig } from '@angular/core';
import { routes } from './app.routes';
import { provideCore } from './core/core.providers';
import { PROJECT_SETTINGS } from './core/settings/project-settings';

export const appConfig: ApplicationConfig = {
  providers: [
    provideCore(routes),
    {
      provide: PROJECT_SETTINGS,
      useValue: () =>
        import('./features/settings/solves-section').then((section) => section.SolvesSection),
    },
  ],
};
