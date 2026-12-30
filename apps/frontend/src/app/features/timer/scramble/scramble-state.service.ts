import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventId } from '../../../shared/cubes/events';
import { SolveScramble } from '../../../shared/solves/solve';
import { Layer, movePadOf, onLayer, withMove, withoutLastMove } from '../move-pad';
import { SCRAMBLE_CHECKER, ScrambleCheck } from '../../../shared/scramble/scramble-check';
import { ScrambleService } from '../scramble.service';
import { TimerSettingsService } from '../../../core/timer-settings.service';

export type TypedState = 'empty' | 'checking' | 'valid' | 'invalid';

// The scramble of the next solve: generated, or typed and checked.
@Injectable()
export class ScrambleState {
  private readonly cubes = inject(CubesService);
  private readonly settings = inject(TimerSettingsService);
  private readonly scrambles = inject(ScrambleService);
  private readonly checkScramble = inject(SCRAMBLE_CHECKER);

  private readonly generated = signal<string | null>(null);
  readonly scramble = this.generated.asReadonly();
  private readonly failed = signal(false);
  readonly scrambleFailed = this.failed.asReadonly();
  private scrambleRequest = 0;
  // The scrambles shown for this event. The position is past the last one while another is awaited.
  private readonly shown = signal<{ event: EventId | null; scrambles: string[]; at: number }>({
    event: null,
    scrambles: [],
    at: 0,
  });
  readonly hasPrevious = computed(() => this.shown().at > 0);
  readonly hasNext = computed(() => this.shown().at < this.shown().scrambles.length - 1);
  private readonly typed = signal('');
  readonly typedScramble = this.typed.asReadonly();
  readonly movePad = computed(() => {
    const puzzle = this.cubes.event()?.puzzle;

    return puzzle === undefined ? null : movePadOf(puzzle);
  });
  readonly layer = signal<Layer>('outer');
  // The check of the text in the field, null while it runs.
  private readonly typedCheck = signal<{ text: string; result: ScrambleCheck | null } | null>(null);
  readonly typedState = computed<TypedState>(() => {
    const check = this.typedCheck();
    if (this.typedScramble().trim() === '' || check === null) {
      return 'empty';
    }
    if (check.result === null) {
      return 'checking';
    }

    return check.result.valid ? 'valid' : 'invalid';
  });
  // Nothing to record with a solve yet: still generated, or typed and not valid.
  readonly awaited = computed(() => {
    const mode = this.settings.scrambles();

    return (
      (mode === 'generated' && this.scramble() === null) ||
      (mode === 'typed' && ['checking', 'invalid'].includes(this.typedState()))
    );
  });
  // The scramble shown, drawn on its puzzle. The clock has no net.
  readonly previewed = computed(() => {
    const puzzle = this.cubes.event()?.puzzle;
    const scramble = this.scramble();

    return puzzle === undefined || puzzle === 'clock' || scramble === null
      ? null
      : { puzzle, scramble };
  });

  constructor() {
    // A first scramble once the session is known, a new one each time its event or the mode changes.
    effect(() => {
      if (this.cubes.event() !== null && this.settings.scrambles() === 'generated') {
        untracked(() => void this.nextScramble());
      }
    });

    // A typed scramble is checked again on a newly picked session: its pad may lack wide moves.
    effect(() => {
      if (this.cubes.event() !== null) {
        untracked(() => {
          this.layer.set('outer');
          void this.checkTyped();
        });
      }
    });
  }

  setTyped(text: string): void {
    this.typed.set(text);
    void this.checkTyped();
  }

  addMove(move: string): void {
    this.setTyped(withMove(this.typedScramble(), onLayer(move, this.layer())));
  }

  removeLastMove(): void {
    this.setTyped(withoutLastMove(this.typedScramble()));
  }

  clearTyped(): void {
    this.setTyped('');
  }

  startAfresh(): void {
    void this.nextScramble();
    this.typed.set('');
    this.typedCheck.set(null);
  }

  scrambleOfSolve(): SolveScramble | null {
    switch (this.settings.scrambles()) {
      case 'generated': {
        const moves = this.scramble();

        return moves === null ? null : { moves, source: 'generated' };
      }
      case 'typed': {
        const result = this.typedCheck()?.result;

        return result?.valid === true ? { moves: result.moves, source: 'typed' } : null;
      }
      case 'none':
        return null;
    }
  }

  async nextScramble(): Promise<void> {
    const request = ++this.scrambleRequest;
    this.generated.set(null);
    this.failed.set(false);
    this.leaveLast();
    if (this.settings.scrambles() !== 'generated') {
      return;
    }

    try {
      const event = this.cubes.event();
      if (event !== null) {
        const scramble = await this.scrambles.next(event.id);
        // A slow scramble of an event left meanwhile must not replace the new one.
        if (request === this.scrambleRequest) {
          this.generated.set(scramble);
          this.shown.update((shown) => ({ ...shown, scrambles: [...shown.scrambles, scramble] }));
        }
      }
    } catch {
      if (request === this.scrambleRequest) {
        this.failed.set(true);
      }
    }
  }

  previousScramble(): void {
    if (this.hasPrevious()) {
      this.show(this.shown().at - 1);
    }
  }

  followingScramble(): void {
    if (this.hasNext()) {
      this.show(this.shown().at + 1);
    }
  }

  private show(at: number): void {
    // A scramble still awaited must not replace the one asked for.
    this.scrambleRequest++;
    this.failed.set(false);
    this.shown.update((shown) => ({ ...shown, at }));
    this.generated.set(this.shown().scrambles[at]);
  }

  // A scramble only suits its event: another event starts afresh.
  private leaveLast(): void {
    const event = this.cubes.event()?.id ?? null;
    this.shown.update((shown) => {
      const scrambles = shown.event === event ? shown.scrambles : [];

      return { event, scrambles, at: scrambles.length };
    });
  }

  // Only the latest text counts: a slower check of an older text is dropped.
  private async checkTyped(): Promise<void> {
    const text = this.typedScramble().trim();
    const puzzle = this.cubes.event()?.puzzle;
    if (text === '' || puzzle === undefined) {
      this.typedCheck.set(null);

      return;
    }

    this.typedCheck.set({ text, result: null });
    const result = await this.checkScramble(puzzle, text);
    if (this.typedCheck()?.text === text) {
      this.typedCheck.set({ text, result });
    }
  }
}
