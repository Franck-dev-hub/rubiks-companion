import { InjectionToken } from '@angular/core';

// Whether a finger drives the app: the instructions then speak of the screen, not of the keyboard.
export const TOUCH_SCREEN = new InjectionToken<boolean>('Touch screen', {
  providedIn: 'root',
  // The test browser has no matchMedia.
  factory: () => globalThis.matchMedia?.('(hover: none)').matches ?? false,
});
