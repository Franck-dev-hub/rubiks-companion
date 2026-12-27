import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragStart,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  LucideBluetooth,
  LucideCheck,
  LucideChevronDown,
  LucideChevronUp,
  LucideEllipsis,
  LucideGripVertical,
  LucidePlus,
} from '@lucide/angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { UndoToast } from '../../core/undo-toast';
import { Cube, Session } from '../../shared/cubes/cube';
import { CubeIcon } from '../../shared/cubes/cube-icon';
import { CubesService } from '../../shared/cubes/cubes.service';
import { EventIcon } from '../../shared/cubes/event-icon';
import { EventId, eventsOf } from '../../shared/cubes/events';
import { SolvesService } from '../../shared/solves/solves.service';
import { Icon } from '../../shared/ui/icon/icon';
import { OptionsSheet } from './options-sheet';

// Where cubes and sessions are created and changed: the timer only picks them.
@Component({
  selector: 'app-cubes-page',
  imports: [
    AppLinkPipe,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    CubeIcon,
    EventIcon,
    Icon,
    OptionsSheet,
    RouterLink,
    TranslocoPipe,
    UndoToast,
  ],
  templateUrl: './cubes-page.html',
  styleUrl: './cubes-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubesPage {
  protected readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly sheet = viewChild.required(OptionsSheet);

  protected readonly icons = {
    smart: LucideBluetooth,
    check: LucideCheck,
    handle: LucideGripVertical,
    up: LucideChevronUp,
    down: LucideChevronDown,
    options: LucideEllipsis,
    add: LucidePlus,
  };
  protected readonly arranging = signal(false);
  // A row is being dragged, so the others slide out of its way.
  protected readonly dragging = signal(false);

  protected readonly events = computed(() => {
    const cube = this.cubes.cube();

    return cube === null ? [] : eventsOf(cube.puzzle);
  });
  protected readonly sessions = computed(() => {
    const current = this.cubes.session();
    const counts = this.solves.counts();

    return current === null
      ? []
      : this.cubes.sessionsOf(current.cubeId, current.event).map((session) => ({
          session,
          current: session.id === current.id,
          count: counts.get(session.id) ?? 0,
        }));
  });
  protected readonly canArrange = computed(
    () => this.cubes.cubes().length > 1 || this.sessions().length > 1,
  );

  constructor() {
    void this.solves.load();
  }

  protected async moveCube(from: number, to: number): Promise<void> {
    await this.cubes.reorderCubes(from, to);
  }

  protected async moveSession(from: number, to: number): Promise<void> {
    const session = this.cubes.session();
    if (session !== null) {
      await this.cubes.reorderSessions(session.cubeId, session.event, from, to);
    }
  }

  // The CDK clones the row for the placeholder before this event, so the clone takes its class by hand.
  protected onDragStarted(event: CdkDragStart): void {
    event.source.getPlaceholderElement().classList.add('cubes-page__row--placeholder');
    this.dragging.set(true);
  }

  protected async dropCube(drop: CdkDragDrop<unknown>): Promise<void> {
    await this.moveCube(drop.previousIndex, drop.currentIndex);
  }

  protected async dropSession(drop: CdkDragDrop<unknown>): Promise<void> {
    await this.moveSession(drop.previousIndex, drop.currentIndex);
  }

  protected editCube(cube: Cube): void {
    this.sheet().openCube(cube);
  }

  protected editSession(session: Session): void {
    this.sheet().openSession(session);
  }

  protected addSession(cube: Cube, event: EventId): void {
    this.sheet().openNewSession(cube, event);
  }

  protected addCube(): void {
    this.sheet().openAddCube();
  }
}
