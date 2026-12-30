import { Injectable, effect, inject, linkedSignal } from '@angular/core';
import { ALGORITHM_SETS, METHODS, Method } from '../../shared/training/algorithm-sets';
import { SolvingMethod } from '../../shared/training/solving-method';
import { SolvingMethodService } from '../../shared/training/solving-method.service';

// Which of the two CFOP the user trains: their method does not say it.
const CFOP_KEY = 'trainer-cfop';

// Only the methods with a set to drill: an empty choice would leave a learner wondering what they miss.
export const DRILLED_METHODS: readonly Method[] = METHODS.filter((method) =>
  ALGORITHM_SETS.some((set) => set.methods.includes(method)),
);

// The filter of the trainer: it opens on the user's method, and changing it leaves that method alone.
// Null shows every set.
@Injectable({ providedIn: 'root' })
export class TrainerMethodService {
  private readonly own = inject(SolvingMethodService).method;

  readonly method = linkedSignal<Method | null>(() => filterOf(this.own()));

  constructor() {
    effect(() => {
      const method = this.method();
      if (method === 'cfop' || method === 'cfop-4look') {
        localStorage.setItem(CFOP_KEY, method);
      }
    });
  }
}

function filterOf(own: SolvingMethod | null): Method | null {
  const wanted = own === 'cfop' && localStorage.getItem(CFOP_KEY) !== 'cfop' ? 'cfop-4look' : own;

  return DRILLED_METHODS.find((method) => method === wanted) ?? null;
}
