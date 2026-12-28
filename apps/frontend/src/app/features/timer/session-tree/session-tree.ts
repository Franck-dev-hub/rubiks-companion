import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  afterNextRender,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideCheck, LucideX } from '@lucide/angular';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { SheetHandle } from '../../../core/sheet-handle';
import { Session } from '../../../shared/cubes/cube';
import { CubeIcon } from '../../../shared/cubes/cube-icon';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventIcon } from '../../../shared/cubes/event-icon';
import { EventId, eventsOf } from '../../../shared/cubes/events';
import { formatResult } from '../../../shared/solves/solve-time';
import { SolvesService } from '../../../shared/solves/solves.service';
import { focusChoice } from '../../../shared/ui/focus-choice';
import { Icon } from '../../../shared/ui/icon/icon';

export type TreeLevel = 'cube' | 'event' | 'session';

const LEVELS: readonly TreeLevel[] = ['cube', 'event', 'session'];

// Picks the cube, then its event, then the session: each level folds to the side once chosen.
// Every tap is recorded at once, so closing at any level keeps a session to time into.
@Component({
  selector: 'app-session-tree',
  imports: [
    AppLinkPipe,
    CubeIcon,
    EventIcon,
    Icon,
    NgTemplateOutlet,
    RouterLink,
    SheetHandle,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-tree.html',
  styleUrl: './session-tree.scss',
})
export class SessionTree {
  protected readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly icons = { check: LucideCheck, close: LucideX };
  protected readonly level = signal<TreeLevel>('cube');
  protected readonly time = formatResult;
  // The longest of the three levels sets the height: the same for all, or the sheet would jump.
  protected readonly rows = computed(() =>
    Math.max(this.cubes.cubes().length, this.events().length, this.sessions().length),
  );
  protected readonly tallied = computed(() =>
    this.cubes.cubes().map((cube) => ({
      cube,
      ...this.tallyOf(this.cubes.sessions().filter((session) => session.cubeId === cube.id)),
    })),
  );
  protected readonly events = computed(() => {
    const cube = this.cubes.cube();

    return cube === null
      ? []
      : eventsOf(cube.puzzle).map((event) => ({
          ...event,
          sessions: this.cubes.sessionsOf(cube.id, event.id).length,
          ...this.tallyOf(this.cubes.sessionsOf(cube.id, event.id)),
        }));
  });
  protected readonly sessions = computed(() => {
    const current = this.cubes.session();
    return current === null
      ? []
      : this.cubes
          .sessionsOf(current.cubeId, current.event)
          .map((session) => ({ session, ...this.tallyOf([session]) }));
  });

  open(level: TreeLevel): void {
    this.show(level);
    // Drawn before it shows: the panel opens on its level instead of folding down to it.
    this.changes.detectChanges();
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  private tallyOf(sessions: readonly Session[]): { count: number; best: number | null } {
    const bests = sessions
      .map((session) => this.solves.bests().get(session.id) ?? null)
      .filter((best) => best !== null);

    return {
      count: sessions.reduce(
        (sum, session) => sum + (this.solves.counts().get(session.id) ?? 0),
        0,
      ),
      best: bests.length === 0 ? null : Math.min(...bests),
    };
  }

  // Before the open level: folded to the side. After it: not shown yet.
  protected folded(level: TreeLevel): boolean {
    return LEVELS.indexOf(level) < LEVELS.indexOf(this.level());
  }

  protected show(level: TreeLevel): void {
    this.level.set(level);
    // The tapped button is gone with its level: the keyboard goes on from the choice in the next one.
    afterNextRender(
      () =>
        focusChoice(
          this.dialog().nativeElement.querySelector(
            '.session-tree__level--open .session-tree__list',
          ),
        ),
      { injector: this.injector },
    );
  }

  protected pickCube(id: string): void {
    this.cubes.selectCube(id);
    this.show('event');
  }

  protected pickEvent(id: EventId): void {
    const cube = this.cubes.cube();
    if (cube !== null) {
      this.cubes.selectEvent(cube.id, id);
      this.show('session');
    }
  }

  protected pickSession(id: string): void {
    this.cubes.select(id);
    this.close();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
