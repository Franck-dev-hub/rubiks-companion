import { Injectable, inject } from '@angular/core';
import { UndoService } from '../../core/undo.service';
import { NumberedSolve } from './solve-sheet';
import { SolvesService } from './solves.service';

// Deletes solves, offering them back.
@Injectable({ providedIn: 'root' })
export class UndoDeleteService {
  private readonly solves = inject(SolvesService);
  private readonly undo = inject(UndoService);

  async remove(numbered: readonly NumberedSolve[]): Promise<void> {
    const ids = numbered.map(({ solve }) => solve.id);
    this.undo.offer({
      ...(numbered.length === 1
        ? { message: 'undo.deletedOne', params: { number: numbered[0].number } }
        : { message: 'undo.deletedMany', params: { count: numbered.length } }),
      undo: async () => {
        await Promise.all(ids.map((id) => this.solves.restore(id)));
      },
    });
    await Promise.all(ids.map((id) => this.solves.remove(id)));
  }
}
