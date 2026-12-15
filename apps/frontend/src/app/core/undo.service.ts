import { Injectable, signal } from '@angular/core';

const UNDO_MS = 6_000;

export interface Undoable {
  // A translation key, with its parameters.
  message: string;
  params?: Record<string, unknown>;
  undo: () => Promise<void>;
}

// The last change offered back for a few seconds: one at a time, a new one replaces it.
@Injectable({ providedIn: 'root' })
export class UndoService {
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly current = signal<Undoable | null>(null);

  offer(undoable: Undoable): void {
    this.clearTimer();
    this.current.set(undoable);
    this.timer = setTimeout(() => this.current.set(null), UNDO_MS);
  }

  async undo(): Promise<void> {
    const current = this.current();
    this.clearTimer();
    this.current.set(null);
    await current?.undo();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
