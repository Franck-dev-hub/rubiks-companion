import { InjectionToken, Type } from '@angular/core';

export interface TrainingView {
  // Above the menu of the page, as the filters of the solves are.
  filters: Type<unknown>;
  stats: Type<unknown>;
}

// The trainer's part of the stats, given by the app: a feature never imports another.
export const TRAINING_VIEW = new InjectionToken<() => Promise<TrainingView>>('TrainingView');
