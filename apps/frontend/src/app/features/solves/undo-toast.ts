import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { UndoDeleteService } from './undo-delete.service';

@Component({
  selector: 'app-undo-toast',
  imports: [TranslocoPipe],
  template: `
    @let deleted = undo.deleted();
    @if (deleted.length > 0) {
      <div class="undo-toast" role="status">
        <span class="undo-toast__text">
          @if (deleted.length === 1) {
            {{ 'undo.deletedOne' | transloco: { number: deleted[0].number } }}
          } @else {
            {{ 'undo.deletedMany' | transloco: { count: deleted.length } }}
          }
        </span>
        <button type="button" class="undo-toast__button" (click)="undo.undo()">
          {{ 'undo.undo' | transloco }}
        </button>
      </div>
    }
  `,
  styleUrl: './undo-toast.scss',
})
export class UndoToast {
  protected readonly undo = inject(UndoDeleteService);
}
