import { Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/language.service';
import { CubesService } from '../cubes/cubes.service';
import { Solve } from './solve';
import { formatSolve } from './solve-time';
import { SolvesService } from './solves.service';

export interface NumberedSolve {
  solve: Solve;
  // Its rank in the session, oldest first, as the timer lists it.
  number: number;
}

// The options of one solve: its scramble and date, a move to another session, a delete.
@Component({
  selector: 'app-solve-sheet',
  imports: [TranslocoPipe],
  templateUrl: './solve-sheet.html',
  styleUrl: './solve-sheet.scss',
})
export class SolveSheet {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly language = inject(LanguageService);

  readonly removed = output<NumberedSolve>();

  protected readonly current = signal<NumberedSolve | null>(null);
  protected readonly step = signal<'options' | 'move'>('options');
  protected readonly target = signal<string | null>(null);
  protected readonly formatSolve = formatSolve;

  protected readonly date = computed(() => {
    const solve = this.current()?.solve;
    if (solve === undefined) {
      return '';
    }

    return new Intl.DateTimeFormat(this.language.language(), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(solve.createdAt);
  });

  // A solve keeps its cube and event, so only their other sessions can take it.
  protected readonly targets = computed(() => {
    const solve = this.current()?.solve;
    if (solve === undefined) {
      return [];
    }

    return this.cubes
      .sessionsOf(solve.cubeId, solve.event)
      .filter((session) => session.id !== solve.sessionId)
      .map((session) => ({ session, count: this.solves.counts().get(session.id) ?? 0 }));
  });

  protected readonly targetName = computed(
    () => this.targets().find(({ session }) => session.id === this.target())?.session.name ?? null,
  );

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(numbered: NumberedSolve): void {
    this.current.set(numbered);
    this.step.set('options');
    this.target.set(null);
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected startMove(): void {
    this.target.set(this.targets()[0]?.session.id ?? null);
    this.step.set('move');
  }

  protected async confirmMove(): Promise<void> {
    const solve = this.current()?.solve;
    const target = this.target();
    if (solve !== undefined && target !== null) {
      await this.solves.moveTo(solve.id, target);
    }
    this.close();
  }

  protected remove(): void {
    const numbered = this.current();
    if (numbered !== null) {
      this.removed.emit(numbered);
    }
    this.close();
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
