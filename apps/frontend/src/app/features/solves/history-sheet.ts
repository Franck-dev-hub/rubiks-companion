import { Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NOW } from '../../core/clock';
import { LanguageService } from '../../core/language.service';
import { HistoryDay, ScrubberMark, groupByDay, scrubberMarks } from './history';
import { Penalty, Solve } from './solve';
import { NumberedSolve } from './solve-sheet';
import { formatCentiseconds, formatSolve } from './solve-time';
import { SolvesService } from './solves.service';
import { UndoDeleteService } from './undo-delete.service';
import { UndoToast } from '../../core/undo-toast';
import { RecordBadges } from './record-badges';

// Every solve of the session, by day, with a scrubber to jump back and a multi-select.
@Component({
  selector: 'app-history-sheet',
  imports: [RecordBadges, TranslocoPipe, UndoToast],
  templateUrl: './history-sheet.html',
  styleUrl: './history-sheet.scss',
})
export class HistorySheet {
  protected readonly solves = inject(SolvesService);
  private readonly undo = inject(UndoDeleteService);
  private readonly language = inject(LanguageService);
  private readonly now = inject(NOW);

  readonly openSolve = output<NumberedSolve>();
  readonly moveSolves = output<Solve[]>();

  protected readonly days = computed(() => groupByDay(this.solves.solves()));
  protected readonly marks = computed(() => scrubberMarks(this.days(), this.now()));
  protected readonly selecting = signal(false);
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly currentDay = signal<string | null>(null);
  protected readonly formatSolve = formatSolve;

  // The mark of the day at the top of the list: the last mark not newer than it.
  protected readonly currentMark = computed(() => {
    const days = this.days().map((day) => day.key);
    const current = days.indexOf(this.currentDay() ?? days[0]);

    return (
      [...this.marks()].reverse().find((mark) => days.indexOf(mark.day) <= current)?.day ?? null
    );
  });

  // The day last jumped to: near the end of the list it cannot reach the top, yet stays current.
  private jumpedTo: string | null = null;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  open(): void {
    this.endSelection();
    this.jumpedTo = null;
    this.currentDay.set(null);
    this.dialog().nativeElement.showModal();
    this.list().nativeElement.scrollTop = 0;
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  endSelection(): void {
    this.selecting.set(false);
    this.selected.set(new Set());
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected toggleSelecting(): void {
    if (this.selecting()) {
      this.endSelection();
    } else {
      this.selecting.set(true);
    }
  }

  protected toggle(id: string): void {
    const selected = new Set(this.selected());
    if (!selected.delete(id)) {
      selected.add(id);
    }
    this.selected.set(selected);
  }

  protected readonly allSelected = computed(
    () => this.selected().size > 0 && this.selected().size === this.solves.solves().length,
  );

  protected toggleAll(): void {
    this.selected.set(
      this.allSelected() ? new Set() : new Set(this.solves.solves().map((solve) => solve.id)),
    );
  }

  protected togglePenalty(solve: Solve, penalty: Exclude<Penalty, 'none'>): void {
    void this.solves.setPenalty(solve.id, solve.penalty === penalty ? 'none' : penalty);
  }

  protected moveSelected(): void {
    const selected = this.selectedSolves();
    if (selected.length > 0) {
      this.moveSolves.emit(selected.map(({ solve }) => solve));
    }
  }

  protected removeSelected(): void {
    const selected = this.selectedSolves();
    if (selected.length > 0) {
      void this.undo.remove(selected);
      this.endSelection();
    }
  }

  protected jumpTo(mark: ScrubberMark): void {
    const list = this.list().nativeElement;
    const day = list.querySelector<HTMLElement>(`#history-${mark.day}`);
    if (day !== null) {
      list.scrollTop = day.offsetTop;
    }
    this.jumpedTo = mark.day;
    this.currentDay.set(mark.day);
  }

  protected onScroll(): void {
    const list = this.list().nativeElement;
    const days = [...list.querySelectorAll<HTMLElement>('.history-sheet__day')];
    const jumped = days.find((day) => day.dataset['day'] === this.jumpedTo);
    if (
      jumped !== undefined &&
      jumped.offsetTop >= list.scrollTop &&
      jumped.offsetTop < list.scrollTop + list.clientHeight
    ) {
      return;
    }
    this.jumpedTo = null;
    const top = [...days].reverse().find((day) => day.offsetTop <= list.scrollTop + 1) ?? days[0];
    this.currentDay.set(top?.dataset['day'] ?? null);
  }

  protected dayTitle(day: HistoryDay): { key: string } | { text: string } {
    const today = new Date(this.now());
    const start = new Date(day.start);
    const daysAgo = Math.round(
      (new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - day.start) /
        86_400_000,
    );
    if (daysAgo === 0) {
      return { key: 'history.today' };
    }
    if (daysAgo === 1) {
      return { key: 'history.yesterday' };
    }

    return {
      text: new Intl.DateTimeFormat(this.language.language(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        ...(start.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }),
      }).format(start),
    };
  }

  protected markLabel(mark: ScrubberMark): { key: string } | { text: string } {
    switch (mark.kind) {
      case 'today':
        return { key: 'history.todayShort' };
      case 'yesterday':
        return { key: 'history.yesterdayShort' };
      case 'day':
        return { text: this.format(mark.start, { day: 'numeric', month: 'short' }) };
      case 'month': {
        const sameYear = new Date(mark.start).getFullYear() === new Date(this.now()).getFullYear();

        return {
          text: this.format(
            mark.start,
            sameYear ? { month: 'short' } : { month: 'short', year: '2-digit' },
          ),
        };
      }
    }
  }

  protected meanOf(day: HistoryDay): string | null {
    return day.mean === null ? null : formatCentiseconds(day.mean);
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  private selectedSolves(): NumberedSolve[] {
    const selected = this.selected();

    return this.days()
      .flatMap((day) => day.solves)
      .filter(({ solve }) => selected.has(solve.id));
  }

  private format(time: number, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.language.language(), options).format(time);
  }
}
