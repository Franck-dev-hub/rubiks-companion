import { InjectionToken } from '@angular/core';

// Wall clock for createdAt and updatedAt, injectable so tests control it.
export const NOW = new InjectionToken<() => number>('Now', {
  providedIn: 'root',
  factory: () => () => Date.now(),
});
