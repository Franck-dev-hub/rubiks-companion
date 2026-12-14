import { Injectable, inject, signal } from '@angular/core';
import { NumberedSolve } from './solve-sheet';
import { SolvesService } from './solves.service';

const UNDO_MS = 6_000;

// The last deleted solves, offered back for a few seconds.
@Injectable({ providedIn: 'root' })
export class UndoDeleteService {
  private readonly solves = inject(SolvesService);
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly deleted = signal<NumberedSolve[]>([]);

  async remove(numbered: readonly NumberedSolve[]): Promise<void> {
    this.clearTimer();
    this.deleted.set([...numbered]);
    this.timer = setTimeout(() => this.deleted.set([]), UNDO_MS);
    await Promise.all(numbered.map(({ solve }) => this.solves.remove(solve.id)));
  }

  async undo(): Promise<void> {
    const deleted = this.deleted();
    this.clearTimer();
    this.deleted.set([]);
    await Promise.all(deleted.map(({ solve }) => this.solves.restore(solve.id)));
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
