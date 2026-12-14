import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// cubing.js's scramble worker imports a chunk that loads this file: there is no page to start there.
if (typeof document !== 'undefined') {
  bootstrapApplication(App, appConfig).catch((err) => console.error(err));
}
