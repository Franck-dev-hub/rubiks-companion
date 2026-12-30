import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { TrainerCase } from '../../shared/training/algorithm-sets';

@Injectable({ providedIn: 'root' })
export class CaseNames {
  private readonly transloco = inject(TranslocoService);

  // "T-perm" in full, translated for a beginner's step.
  readonly label = (trainerCase: TrainerCase): string =>
    trainerCase.id.startsWith('pll/') ? `${trainerCase.name}-perm` : this.full(trainerCase);

  // Where the set is already named.
  readonly short = (trainerCase: TrainerCase): string =>
    trainerCase.id.startsWith('cross/')
      ? this.transloco.translate('trainer.cross.moves', { count: Number(trainerCase.id.slice(6)) })
      : this.full(trainerCase);

  private readonly full = (trainerCase: TrainerCase): string =>
    trainerCase.translated
      ? this.transloco.translate(`trainer.lbl.${trainerCase.name}.name`)
      : trainerCase.name;
}
