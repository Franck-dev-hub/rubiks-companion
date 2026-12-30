import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { PATH_STEPS, Page, Part } from './path-steps';
import { PathService } from './path.service';

const TURN_MS = 400;
const PAUSE_MS = 220;
// The time a cube takes to show another state before it turns.
const PLACE_MS = 80;
// A long sequence played in one go is there for its result: it goes quicker.
const LONG = 12;
const HURRY = 2;
const NUMBERED = /^\d+[.)]\s*/;

// One line of what to do: how to hold the cube, or a gesture.
export interface Row {
  label: string;
  part: Part | null;
  // Its first move among those of the page.
  start: number;
}

// What one touch of the button does: a gesture once, or nothing to turn.
interface Unit {
  row: number;
  round: number;
  start: number;
  count: number;
}

// Where the reader is in the gestures of a page. Nothing turns until they ask.
@Injectable()
export class PagePlayer {
  private readonly path = inject(PathService);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService);

  readonly page = computed<Page | null>(
    () => PATH_STEPS[this.path.stepIndex()]?.pages[this.path.pageIndex()] ?? null,
  );
  private readonly words = computed(() => {
    // Read for its change: the words follow the language.
    this.language.language();
    const page = this.page();
    const key = `pages.${this.path.step()?.id}.${page?.id}.text`;
    const found = this.translate(key);
    // A page whose title says it all has no text.
    const text = found === `path.${key}` ? '' : found;
    const lines = text.split('\n');
    // Numbered lines name the gestures, the last ones first: those before say how to hold the cube.
    const named =
      page !== null &&
      page.parts.length > 0 &&
      lines.length >= page.parts.length &&
      lines.every((line) => NUMBERED.test(line));

    return { text, lines: named ? lines.map((line) => line.replace(NUMBERED, '')) : null };
  });
  // Null when the rows already say it.
  readonly text = computed(() => (this.words().lines === null ? this.words().text : null));
  readonly rows = computed<readonly Row[]>(() => {
    const [parts, { lines }] = [this.page()?.parts ?? [], this.words()];
    const holds = lines === null ? 0 : lines.length - parts.length;
    let start = 0;

    return [
      ...(lines ?? []).slice(0, holds).map((label) => ({ label, part: null, start: 0 })),
      ...parts.map((part, index) => {
        const row = { label: lines?.[holds + index] ?? this.nameOf(part), part, start };
        start += part.moves.length * part.times;

        return row;
      }),
    ];
  });
  private readonly units = computed<readonly Unit[]>(() =>
    this.rows().flatMap(({ part, start }, row) =>
      part === null
        ? [{ row, round: 1, start, count: 0 }]
        : Array.from({ length: part.times }, (_, index) => ({
            row,
            round: index + 1,
            start: start + index * part.moves.length,
            count: part.moves.length,
          })),
    ),
  );

  readonly step = signal(0);
  // The unit done last, -1 before the first.
  private readonly cursor = signal(-1);
  private readonly hurried = signal(false);
  private readonly first = computed(() => (this.units()[0]?.count === 0 ? 0 : -1));
  readonly current = computed(() => this.units()[this.cursor()] ?? null);
  // The move just played, in the current gesture.
  readonly move = computed(() => {
    const [unit, step] = [this.current(), this.step()];

    return unit !== null && step > unit.start ? step - unit.start - 1 : -1;
  });
  readonly atStart = computed(() => this.cursor() <= this.first() && this.step() === 0);
  readonly ended = computed(() => this.cursor() >= this.units().length - 1);
  readonly turnMs = computed(() => TURN_MS / (this.hurried() ? HURRY : 1));

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      this.units();
      untracked(() => this.rewind());
    });
  }

  rewind(): void {
    clearTimeout(this.timer);
    this.hurried.set(false);
    this.step.set(0);
    this.cursor.set(this.first());
  }

  next(): void {
    this.play(this.cursor() + 1);
  }

  previous(): void {
    clearTimeout(this.timer);
    const unit = this.units()[this.cursor() - 1];
    this.cursor.update((cursor) => cursor - 1);
    this.step.set(unit === undefined ? 0 : unit.start + unit.count);
  }

  // The gesture of a row, in the round it is in.
  playRow(row: number): void {
    const [units, current] = [this.units(), this.current()];
    this.play(current?.row === row ? this.cursor() : units.findIndex((unit) => unit.row === row));
  }

  // One move alone.
  playMove(row: number, move: number): void {
    const [units, current] = [this.units(), this.current()];
    const index =
      current?.row === row ? this.cursor() : units.findIndex((unit) => unit.row === row);
    const start = units[index].start + move;
    this.cursor.set(index);
    this.run(start, start + 1);
  }

  playAll(): void {
    this.rewind();
    this.hurried.set((this.page()?.moves.length ?? 0) > LONG);
    this.playOn(this.first() + 1);
  }

  private play(index: number): void {
    const unit = this.units()[index];
    this.hurried.set(false);
    this.cursor.set(index);
    this.run(unit.start, unit.start + unit.count);
  }

  private playOn(index: number): void {
    const unit = this.units()[index];
    if (unit !== undefined) {
      this.cursor.set(index);
      this.run(unit.start, unit.start + unit.count, () => this.playOn(index + 1));
    }
  }

  private run(from: number, to: number, then?: () => void): void {
    clearTimeout(this.timer);
    const turn = (): void => {
      if (this.step() >= to) {
        then?.();

        return;
      }
      this.step.update((step) => step + 1);
      this.timer = setTimeout(turn, this.turnMs() + PAUSE_MS / (this.hurried() ? HURRY : 1));
    };
    if (this.step() === from) {
      turn();
    } else {
      this.step.set(from);
      this.timer = setTimeout(turn, PLACE_MS);
    }
  }

  private nameOf({ name, moves }: Part): string {
    return this.translate(name === null ? `turns.${moves[0]}` : `parts.${name}`);
  }

  private translate(key: string): string {
    return this.transloco.translate(`path.${key}`);
  }
}
