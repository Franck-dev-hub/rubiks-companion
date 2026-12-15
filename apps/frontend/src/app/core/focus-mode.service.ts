import { Injectable, signal } from '@angular/core';

// On a phone, the timer's lowest step: the tab bar steps aside with the rest of the chrome.
@Injectable({ providedIn: 'root' })
export class FocusModeService {
  readonly on = signal(false);
}
