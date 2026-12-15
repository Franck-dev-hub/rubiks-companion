import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { UndoService } from './undo.service';

@Component({
  selector: 'app-undo-toast',
  imports: [TranslocoPipe],
  template: `
    @if (undo.current(); as current) {
      <div class="undo-toast" role="status">
        <span class="undo-toast__text">{{ current.message | transloco: current.params }}</span>
        <button type="button" class="undo-toast__button" (click)="undo.undo()">
          {{ 'undo.undo' | transloco }}
        </button>
      </div>
    }
  `,
  styleUrl: './undo-toast.scss',
})
export class UndoToast {
  protected readonly undo = inject(UndoService);
}
