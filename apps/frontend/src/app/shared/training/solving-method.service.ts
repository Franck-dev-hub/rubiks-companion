import { Injectable, effect, signal } from '@angular/core';
import { SOLVING_METHODS, SolvingMethod } from './solving-method';

const STORAGE_KEY = 'solving-method';
// The trainer kept its filter there before the user had a method of their own.
const OLD_KEY = 'trainer-method';

// How the user solves the 3x3x3, whatever the cube in hand. Null until they say it.
@Injectable({ providedIn: 'root' })
export class SolvingMethodService {
  readonly method = signal<SolvingMethod | null>(stored());

  constructor() {
    effect(() => {
      const method = this.method();
      if (method === null) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, method);
      }
    });
  }
}

function stored(): SolvingMethod | null {
  const value = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_KEY)?.split('-')[0];

  return SOLVING_METHODS.find((method) => method === value) ?? null;
}
