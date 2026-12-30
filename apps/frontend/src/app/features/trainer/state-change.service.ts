import { Injectable, inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { LearningState } from '../../core/case-state';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { DrillsService } from '../../shared/training/drills.service';

// Sets the state of cases by hand, with an undo.
@Injectable({ providedIn: 'root' })
export class StateChange {
  private readonly drills = inject(DrillsService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  async apply(caseIds: readonly string[], state: LearningState): Promise<void> {
    const undo = await this.drills.setState(caseIds, state);
    this.toasts.show(
      this.transloco.translate('trainer.states.changed', { count: caseIds.length }),
      {
        tone: 'success',
        action: {
          label: this.transloco.translate('trainer.states.undo'),
          run: () => void undo(),
        },
      },
    );
  }
}
