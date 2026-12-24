import { Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SheetHandle } from '../../core/sheet-handle';
import { LanguageService } from '../../core/i18n/language.service';
import { CubesService } from '../cubes/cubes.service';
import { Solve } from './solve';
import { formatSolve } from './solve-time';
import { SolvesService } from './solves.service';
import { RecordBadges } from './record-badges';

export interface NumberedSolve {
  solve: Solve;
  // Its rank in the session, oldest first, as the timer lists it.
  number: number;
}

// The options of one solve, its scramble, date, move and delete, or the move of several solves.
@Component({
  selector: 'app-solve-sheet',
  imports: [SheetHandle, RecordBadges, TranslocoPipe],
  templateUrl: './solve-sheet.html',
  styleUrl: './solve-sheet.scss',
})
export class SolveSheet {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly language = inject(LanguageService);

  readonly removed = output<NumberedSolve>();
  readonly moved = output<void>();

  protected readonly current = signal<NumberedSolve | null>(null);
  protected readonly step = signal<'options' | 'move'>('options');
  protected readonly topRecord = computed(() => {
    const id = this.current()?.solve.id;

    return id === undefined ? null : this.solves.topRecord(id);
  });
  // The solves to move: the one of the options, or a selection from the history.
  protected readonly moving = signal<Solve[]>([]);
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
    const solve = this.moving()[0];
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
    this.dialog().nativeElement.showModal();
  }

  // The solves come from one session, so they share their cube and event.
  openMove(solves: readonly Solve[]): void {
    this.current.set(null);
    this.showMove(solves);
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected startMove(): void {
    const solve = this.current()?.solve;
    if (solve !== undefined) {
      this.showMove([solve]);
    }
  }

  protected async confirmMove(): Promise<void> {
    const target = this.target();
    if (target !== null) {
      await Promise.all(this.moving().map((solve) => this.solves.moveTo(solve.id, target)));
      this.moved.emit();
    }
    this.close();
  }

  private showMove(solves: readonly Solve[]): void {
    this.moving.set([...solves]);
    this.target.set(this.targets()[0]?.session.id ?? null);
    this.step.set('move');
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
