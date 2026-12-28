import { Injectable, inject, signal } from '@angular/core';
import { CaseNote } from '../../core/case-note';
import { NOW } from '../../core/clock';
import { LOCAL_STORE } from '../../core/local-store';

@Injectable({ providedIn: 'root' })
export class CaseNotesService {
  private readonly store = inject(LOCAL_STORE);
  private readonly now = inject(NOW);
  private readonly notes = signal<ReadonlyMap<string, CaseNote>>(new Map());

  async load(): Promise<void> {
    const notes = await (await this.store).all('caseNotes');
    this.notes.set(new Map(notes.map((note) => [note.id, note])));
  }

  // Null when the user wrote nothing: the app's words show.
  textOf(caseId: string): string | null {
    const note = this.notes().get(caseId);

    return note === undefined || note.deletedAt !== null ? null : note.text;
  }

  async write(caseId: string, text: string): Promise<void> {
    const now = this.now();
    const trimmed = text.trim();
    const previous = this.notes().get(caseId);
    if (trimmed === '' && previous === undefined) {
      return;
    }
    const note: CaseNote = {
      id: caseId,
      text: trimmed,
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      deletedAt: trimmed === '' ? now : null,
    };
    await (await this.store).put('caseNotes', note);
    this.notes.update((notes) => new Map(notes).set(caseId, note));
  }
}
