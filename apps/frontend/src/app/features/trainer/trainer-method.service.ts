import { Injectable, effect, signal } from '@angular/core';
import { ALGORITHM_SETS, METHODS, Method } from '../../shared/training/algorithm-sets';

const STORAGE_KEY = 'trainer-method';

// Only the methods with a set to drill: an empty choice would leave a learner wondering what they miss.
export const DRILLED_METHODS: readonly Method[] = METHODS.filter((method) =>
  ALGORITHM_SETS.some((set) => set.methods.includes(method)),
);

// The method the user trains: it narrows the sets on every page of the trainer. Null shows them all.
@Injectable({ providedIn: 'root' })
export class TrainerMethodService {
  readonly method = signal<Method | null>(
    DRILLED_METHODS.find((each) => each === localStorage.getItem(STORAGE_KEY)) ?? null,
  );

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
