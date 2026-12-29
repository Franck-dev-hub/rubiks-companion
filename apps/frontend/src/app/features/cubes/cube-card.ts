import { CdkDrag, CdkDragHandle, CdkDragStart, CdkDropList } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  IconBluetooth,
  IconChevronDown,
  IconChevronUp,
  IconDots,
  IconGripVertical,
  IconPlus,
} from '@tabler/icons-angular';
import { Cube, Session } from '../../shared/cubes/cube';
import { CubeIcon } from '../../shared/cubes/cube-icon';
import { CubesService } from '../../shared/cubes/cubes.service';
import { EventIcon } from '../../shared/cubes/event-icon';
import { EventId, eventById, eventsOf, mainEventOf } from '../../shared/cubes/events';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { SolvesService } from '../../shared/solves/solves.service';
import { Icon } from '../../shared/ui/icon/icon';
import { Thumb } from '../../shared/thumb/thumb';

// A cube, unfolded on the sessions of one of its events.
@Component({
  selector: 'app-cube-card',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CubeIcon,
    EventIcon,
    Icon,
    NgTemplateOutlet,
    Thumb,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cube-card.html',
  styleUrl: './cube-card.scss',
})
export class CubeCard {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);

  readonly cube = input.required<Cube>();
  readonly open = input.required<boolean>();
  readonly arranging = input.required<boolean>();
  readonly first = input.required<boolean>();
  readonly last = input.required<boolean>();
  readonly toggled = output();
  // One place up or down.
  readonly moved = output<-1 | 1>();
  readonly edited = output();
  readonly sessionEdited = output<Session>();
  readonly sessionAdded = output<EventId>();

  protected readonly icons = {
    smart: IconBluetooth,
    handle: IconGripVertical,
    up: IconChevronUp,
    down: IconChevronDown,
    options: IconDots,
    add: IconPlus,
  };
  protected readonly time = formatCentiseconds;
  protected readonly dragging = signal(false);

  protected readonly current = computed(() => this.cubes.cube()?.id === this.cube().id);
  // The best is the main event's: a record made another way is not one of the cube.
  protected readonly tally = computed(() => {
    const { id, puzzle } = this.cube();

    return {
      count: this.solves.tallyOf(this.cubes.sessions().filter((each) => each.cubeId === id)).count,
      best: this.solves.tallyOf(this.cubes.sessionsOf(id, mainEventOf(puzzle))).best,
    };
  });
  // Null when the timer is on another cube.
  private readonly currentEvent = computed(() =>
    this.current() ? (this.cubes.session()?.event ?? null) : null,
  );
  // Looking at an event leaves the timer alone: only picking a session changes it.
  protected readonly event = linkedSignal<EventId | null, EventId>({
    source: this.currentEvent,
    computation: (current, previous) =>
      current ??
      previous?.value ??
      this.cubes.lastSessionOf(this.cube().id)?.event ??
      mainEventOf(this.cube().puzzle),
  });
  protected readonly events = computed(() => eventsOf(this.cube().puzzle));
  protected readonly official = computed(() => eventById(this.event()).official);
  protected readonly sessions = computed(() => {
    const currentId = this.cubes.session()?.id;

    return this.cubes.sessionsOf(this.cube().id, this.event()).map((session) => ({
      session,
      current: session.id === currentId,
      ...this.solves.tallyOf([session]),
    }));
  });

  protected pick(session: Session): void {
    this.cubes.select(session.id);
  }

  protected async moveSession(from: number, to: number): Promise<void> {
    await this.cubes.reorderSessions(this.cube().id, this.event(), from, to);
  }

  // The CDK clones the row for the placeholder before this event, so the clone takes its class by hand.
  protected onDragStarted(event: CdkDragStart): void {
    event.source.getPlaceholderElement().classList.add('cube-card__row--placeholder');
    this.dragging.set(true);
  }
}
