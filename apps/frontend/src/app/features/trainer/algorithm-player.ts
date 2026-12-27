import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  LucideChevronLeft,
  LucideChevronRight,
  LucidePause,
  LucidePlay,
  LucideRotateCcw,
} from '@lucide/angular';
import { scrambledFacelets } from '../../shared/cube/cube-pattern';
import { CubeArrows } from '../../shared/cube/cube-arrows';
import { CubeTurntable } from '../../shared/cube/cube-turntable';
import { LayerTurn, layerTurn, reversed } from '../../shared/cube/layer-turn';
import { Icon } from '../../shared/ui/icon/icon';
import { FACE_FILLS } from './case-fills';
import { focusOn } from './slot-look';
import { CaseLook } from './trainer-case';

const TURN_MS = 420;
const PAUSE_MS = 220;

// The case in 3D, solved move by move.
@Component({
  selector: 'app-algorithm-player',
  imports: [CubeArrows, CubeTurntable, Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './algorithm-player.html',
  styleUrl: './algorithm-player.scss',
})
export class AlgorithmPlayer {
  readonly algorithm = input.required<string>();
  readonly look = input<CaseLook>('permutation');

  protected readonly icons = {
    back: LucideChevronLeft,
    forward: LucideChevronRight,
    pause: LucidePause,
    play: LucidePlay,
    restart: LucideRotateCcw,
  };
  protected readonly colours = FACE_FILLS;
  protected readonly moves = computed(() => this.algorithm().split(' '));
  // The cube before each move, then solved.
  protected readonly states = signal<readonly string[]>([]);
  protected readonly step = signal(0);
  protected readonly playing = signal(false);
  protected readonly turn = signal<LayerTurn | null>(null);
  protected readonly angle = signal(0);

  protected readonly shown = computed(() => {
    const facelets = this.states()[this.step()];

    return facelets === undefined ? null : focusOn(this.look(), facelets);
  });

  private readonly turntable = viewChild(CubeTurntable);
  private frame = 0;
  private pause: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.halt());
    effect(() => {
      const algorithm = this.algorithm();
      untracked(() => {
        this.goTo(0);
        this.states.set([]);
      });
      void statesOf(algorithm).then((states) => {
        if (algorithm === this.algorithm()) {
          this.states.set(states);
        }
      });
    });
  }

  protected toggle(): void {
    if (this.playing()) {
      this.halt();

      return;
    }
    if (this.step() === this.moves().length) {
      this.goTo(0);
    }
    this.playing.set(true);
    this.playNext();
  }

  // The view turned by hand comes back too.
  protected restart(): void {
    this.goTo(0);
    this.turntable()?.reset();
  }

  protected goTo(step: number): void {
    this.halt();
    this.step.set(step);
  }

  protected forward(): void {
    this.halt();
    const step = this.step();
    if (step < this.moves().length) {
      this.animate(layerTurn(this.moves()[step]), () => this.step.set(step + 1));
    }
  }

  protected back(): void {
    this.halt();
    const step = this.step();
    if (step > 0) {
      this.animate(reversed(layerTurn(this.moves()[step - 1])), () => this.step.set(step - 1));
    }
  }

  private playNext(): void {
    const step = this.step();
    this.animate(layerTurn(this.moves()[step]), () => {
      this.step.set(step + 1);
      if (step + 1 === this.moves().length) {
        this.playing.set(false);

        return;
      }
      this.pause = setTimeout(() => this.playNext(), PAUSE_MS);
    });
  }

  private animate(turn: LayerTurn, done: () => void): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done();

      return;
    }
    const duration = TURN_MS * (Math.abs(turn.quarters) === 2 ? 1.5 : 1);
    let startedAt: number | null = null;
    this.angle.set(0);
    this.turn.set(turn);
    const tick = (now: number): void => {
      startedAt ??= now;
      const progress = Math.min(1, (now - startedAt) / duration);
      if (progress === 1) {
        this.turn.set(null);
        done();

        return;
      }
      this.angle.set(progress * progress * (3 - 2 * progress));
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private halt(): void {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.pause);
    this.turn.set(null);
    this.playing.set(false);
  }
}

async function statesOf(algorithm: string): Promise<string[]> {
  const { Alg } = await import('cubing/alg');
  const setup = Alg.fromString(algorithm).invert().toString();
  const moves = algorithm.split(' ');

  return Promise.all(
    [...moves, ''].map((_, index) =>
      scrambledFacelets([setup, ...moves.slice(0, index)].join(' ')),
    ),
  );
}
