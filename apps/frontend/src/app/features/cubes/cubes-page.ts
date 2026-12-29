import { CdkDrag, CdkDragStart, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconPlus } from '@tabler/icons-angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { UndoToast } from '../../core/undo-toast';
import { CubesService } from '../../shared/cubes/cubes.service';
import { eventsOf } from '../../shared/cubes/events';
import { SolvesService } from '../../shared/solves/solves.service';
import { Icon } from '../../shared/ui/icon/icon';
import { CubeCard } from './cube-card';
import { OptionsSheet } from './options-sheet';

// Where cubes and sessions are created and changed: the timer only picks them.
@Component({
  selector: 'app-cubes-page',
  imports: [
    AppLinkPipe,
    CdkDrag,
    CdkDropList,
    CubeCard,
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

  protected readonly addIcon = IconPlus;
  protected readonly arranging = signal(false);
  // A card is being dragged, so the others slide out of its way.
  protected readonly dragging = signal(false);
  // Its own signal: read in the source below, any change to a cube would unfold it again.
  private readonly currentId = computed(() => this.cubes.cube()?.id);
  // The cube in hand unfolds. The others stay as they are: folding one would move the tapped session.
  protected readonly opened = linkedSignal<string | undefined, ReadonlySet<string>>({
    source: this.currentId,
    computation: (id, previous) =>
      new Set([...(previous?.value ?? []), ...(id === undefined ? [] : [id])]),
  });
  protected readonly canArrange = computed(() => {
    const cubes = this.cubes.cubes();

    return (
      cubes.length > 1 ||
      cubes.some(({ id, puzzle }) =>
        eventsOf(puzzle).some((event) => this.cubes.sessionsOf(id, event.id).length > 1),
      )
    );
  });

  constructor() {
    void inject(SolvesService).load();
  }

  protected toggle(id: string): void {
    this.opened.update((opened) =>
      opened.has(id)
        ? new Set([...opened].filter((each) => each !== id))
        : new Set([...opened, id]),
    );
  }

  protected async moveCube(from: number, to: number): Promise<void> {
    await this.cubes.reorderCubes(from, to);
  }

  // The CDK clones the card for the placeholder before this event, so the clone takes its class by hand.
  protected onDragStarted(event: CdkDragStart): void {
    event.source.getPlaceholderElement().classList.add('cubes-page__card--placeholder');
    this.dragging.set(true);
  }
}
