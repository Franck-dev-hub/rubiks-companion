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
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPause,
  IconPlayerPlay,
  IconRotate,
} from '@tabler/icons-angular';
import { scrambledFacelets } from '../../shared/cube/cube-pattern';
import { CubeArrows } from '../../shared/cube/cube-arrows';
import { CubeTurntable } from '../../shared/cube/cube-turntable';
import { LayerTurn, layerTurn, reversed } from '../../shared/cube/layer-turn';
import { TurnQueue } from '../../shared/cube/turn-queue';
import { Icon } from '../../shared/ui/icon/icon';
import { FACE_FILLS } from './case-fills';
import { PlayerSpeed, SPEEDS, Speed } from './player-speed';
import { focusOnStep } from './slot-look';
import { CaseLook, TrainerCase } from './trainer-case';

const TURN_MS = 420;
const PAUSE_MS = 220;
const SPEED_KEY = 'trainer-player-speed';

// The case in 3D, solved move by move.
@Component({
  selector: 'app-algorithm-player',
  imports: [CubeArrows, CubeTurntable, Icon, PlayerSpeed, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './algorithm-player.html',
  styleUrl: './algorithm-player.scss',
})
export class AlgorithmPlayer {
  readonly trainerCase = input.required<TrainerCase>();
  readonly algorithm = input.required<string>();
  readonly look = input<CaseLook>('permutation');

  protected readonly icons = {
    back: IconChevronLeft,
    forward: IconChevronRight,
    pause: IconPlayerPause,
    play: IconPlayerPlay,
    restart: IconRotate,
  };
  protected readonly colours = FACE_FILLS;
  protected readonly moves = computed(() => this.algorithm().split(' '));
  // The cube before each move, then solved.
  protected readonly states = signal<readonly string[]>([]);
  protected readonly step = signal(0);
  protected readonly playing = signal(false);
  // Kept from one case to the next.
  protected readonly speed = signal<Speed>(
    SPEEDS.find((each) => String(each) === localStorage.getItem(SPEED_KEY)) ?? 1,
  );
  protected readonly turn = signal<LayerTurn | null>(null);
  protected readonly angle = signal(0);

  protected readonly shown = computed(() => {
    const facelets = this.states()[this.step()];

    return facelets === undefined ? null : focusOnStep(this.look(), this.trainerCase(), facelets);
  });

  private readonly turntable = viewChild(CubeTurntable);
  private readonly queue = new TurnQueue();
  // The step the waiting turns lead to.
  private target = 0;
  private pause: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.goTo(0));
    effect(() => localStorage.setItem(SPEED_KEY, String(this.speed())));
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
      this.hold();

      return;
    }
    if (this.target === this.moves().length) {
      this.goTo(0);
    }
    this.playing.set(true);
    // A turn under way calls the next one when it ends.
    if (this.queue.idle) {
      this.turnTo(this.target + 1);
    }
  }

  // The view turned by hand comes back too.
  protected restart(): void {
    this.goTo(0);
    this.turntable()?.reset();
  }

  protected goTo(step: number): void {
    this.hold();
    this.queue.clear();
    this.turn.set(null);
    this.target = step;
    this.step.set(step);
  }

  protected forward(): void {
    this.hold();
    if (this.target < this.moves().length) {
      this.turnTo(this.target + 1);
    }
  }

  protected back(): void {
    this.hold();
    if (this.target > 0) {
      this.turnTo(this.target - 1);
    }
  }

  private turnTo(step: number): void {
    const move = layerTurn(this.moves()[Math.min(step, this.target)]);
    const turn = step > this.target ? move : reversed(move);
    this.target = step;
    this.queue.add({
      durationMs: (TURN_MS / this.speed()) * (Math.abs(turn.quarters) === 2 ? 1.5 : 1),
      frame: (part) => {
        this.turn.set(turn);
        this.angle.set(part);
      },
      done: () => {
        this.turn.set(null);
        this.step.set(step);
        this.playOn();
      },
    });
  }

  private playOn(): void {
    if (!this.playing() || this.step() !== this.target) {
      return;
    }
    if (this.target === this.moves().length) {
      this.playing.set(false);

      return;
    }
    this.pause = setTimeout(() => this.turnTo(this.target + 1), PAUSE_MS / this.speed());
  }

  // The turn under way still ends: a cube is never left between two moves.
  private hold(): void {
    clearTimeout(this.pause);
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
