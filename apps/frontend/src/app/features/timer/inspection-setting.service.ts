import { Injectable, effect, signal } from '@angular/core';

const STORAGE_KEY = 'rubiks-companion.inspection';

@Injectable({ providedIn: 'root' })
export class InspectionSettingService {
  readonly enabled = signal(localStorage.getItem(STORAGE_KEY) === 'on');

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, this.enabled() ? 'on' : 'off'));
  }
}
