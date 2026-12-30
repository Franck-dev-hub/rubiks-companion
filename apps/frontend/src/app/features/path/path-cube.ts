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
import { IconFocusCentered } from '@tabler/icons-angular';
import { CubeAxes } from '../../shared/cube/cube-axes';
import { CubeTurntable } from '../../shared/cube/cube-turntable';
import { LayerTurn, layerTurn, reversed } from '../../shared/cube/layer-turn';
import { turn as turned } from '../../shared/cube/facelets';
import { BELOW_VIEW, FRONT_VIEW } from '../../shared/cube/quaternion';
import { TurnQueue } from '../../shared/cube/turn-queue';
import { FACE_FILLS } from '../../shared/training/case-fills';
import { statesOf } from '../../shared/training/case-start';
import { Icon } from '../../shared/ui/icon/icon';
import { Scene, shownIn } from './path-steps';

// The cube of a scene after a given move: one move further or back, the layer turns.
@Component({
  selector: 'app-path-cube',
  imports: [CubeAxes, CubeTurntable, Icon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (facelets(); as facelets) {
      <app-cube-turntable
        [facelets]="facelets"
        [colours]="colours"
        [layered]="true"
        [turn]="turn()"
        [angle]="angle()"
        [view]="view()"
      />
    }
    @if (axes()) {
      <app-cube-axes class="path-cube__axes" [rotation]="turntable()?.rotation() ?? view()" />
    }
    @if (!bare()) {
      <button
        class="path-cube__reset"
        type="button"
        [attr.aria-label]="'path.cube.reset' | transloco"
        [title]="'path.cube.reset' | transloco"
        (click)="resetView()"
      >
        <app-icon class="path-cube__icon" [icon]="resetIcon" />
      </button>
    }
  `,
  styleUrl: './path-cube.scss',
})
export class PathCube {
  readonly scene = input.required<Scene>();
  readonly step = input(0);
  readonly turnMs = input(600);
  // Its parent has the button that resets the view.
  readonly bare = input(false);
  // The axes of x, y and z, where these letters are taught.
  readonly axes = input(false);

  protected readonly resetIcon = IconFocusCentered;
  protected readonly view = computed(() => (this.scene().fromBelow ? BELOW_VIEW : FRONT_VIEW));
  protected readonly colours = FACE_FILLS;
  protected readonly turn = signal<LayerTurn | null>(null);
  protected readonly angle = signal(0);
  protected readonly turntable = viewChild(CubeTurntable);
  private readonly states = signal<readonly string[]>([]);
  // The step on screen: it follows the one asked once the layer has turned.
  private readonly shown = signal(0);
  protected readonly facelets = computed(() => {
    const facelets = this.states()[this.shown()];

    return facelets === undefined ? null : shownIn(this.scene(), facelets);
  });

  private readonly queue = new TurnQueue();
  private target = 0;
  // The moves the user added after those of the scene.
  private added: string[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.queue.clear());
    effect(() => {
      const scene = this.scene();
      untracked(() => {
        this.states.set([]);
        this.added = [];
        this.jump(this.step());
      });
      void statesOf(scene.moves.join(' '), scene.goal).then((states) => {
        if (scene === this.scene()) {
          this.states.set(states);
        }
      });
    });
    effect(() => {
      const step = this.step();
      untracked(() => {
        if (Math.abs(step - this.target) === 1 && this.states().length > 0) {
          this.turnTo(step);
        } else if (step !== this.target) {
          this.jump(step);
        }
      });
    });
  }

  resetView(): void {
    this.turntable()?.reset();
  }

  add(move: string): void {
    const last = this.states().at(-1);
    if (last === undefined) {
      return;
    }
    this.added.push(move);
    this.states.update((states) => [...states, turned(last, move)]);
    this.turnTo(this.target + 1);
  }

  // Back to the cube of the scene, seen from the front.
  restart(): void {
    this.states.update((states) => states.slice(0, states.length - this.added.length));
    this.added = [];
    this.jump(this.step());
    this.resetView();
  }

  private jump(step: number): void {
    this.queue.clear();
    this.turn.set(null);
    this.target = step;
    this.shown.set(step);
  }

  private turnTo(step: number): void {
    const move = layerTurn([...this.scene().moves, ...this.added][Math.min(step, this.target)]);
    const turn = step > this.target ? move : reversed(move);
    this.target = step;
    this.queue.add({
      durationMs: this.turnMs(),
      frame: (part) => {
        this.turn.set(turn);
        this.angle.set(part);
      },
      done: () => {
        this.turn.set(null);
        this.shown.set(step);
      },
    });
  }
}
