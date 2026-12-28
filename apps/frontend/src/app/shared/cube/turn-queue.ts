export interface QueuedTurn {
  durationMs: number;
  // From 0 to 1, eased.
  frame: (part: number) => void;
  done: () => void;
}

// How much faster a turn goes for each one waiting behind it.
const HURRY = 2;

// Turns played one after the other: a click during a turn hurries it instead of starting it over.
export class TurnQueue {
  private readonly turns: QueuedTurn[] = [];
  private request = 0;
  private last: number | null = null;
  private part = 0;

  get idle(): boolean {
    return this.turns.length === 0;
  }

  add(turn: QueuedTurn): void {
    this.turns.push(turn);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.finish();
    } else {
      this.schedule();
    }
  }

  // Jumps to where the waiting turns lead.
  finish(): void {
    const waiting = [...this.turns];
    this.clear();
    waiting.forEach((turn) => turn.done());
  }

  clear(): void {
    cancelAnimationFrame(this.request);
    this.turns.length = 0;
    this.request = 0;
    this.last = null;
    this.part = 0;
  }

  private schedule(): void {
    if (this.request === 0) {
      this.request = requestAnimationFrame((now) => this.tick(now));
    }
  }

  private tick(now: number): void {
    this.request = 0;
    const turn = this.turns[0];
    const speed = 1 + HURRY * (this.turns.length - 1);
    this.part += ((now - (this.last ?? now)) * speed) / turn.durationMs;
    this.last = now;
    if (this.part < 1) {
      turn.frame(this.part * this.part * (3 - 2 * this.part));
    } else {
      this.turns.shift();
      this.part = 0;
      turn.done();
      // In the same frame, or the cube would stand still for one between two turns.
      this.turns[0]?.frame(0);
    }
    if (this.idle) {
      this.last = null;
    } else {
      this.schedule();
    }
  }
}
