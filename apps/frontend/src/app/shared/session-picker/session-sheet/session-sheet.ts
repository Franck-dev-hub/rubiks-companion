import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LucideCheck, LucideLayers } from '@lucide/angular';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubeIcon } from '../../cubes/cube-icon';
import { CubesService } from '../../cubes/cubes.service';
import { EventIcon } from '../../cubes/event-icon';
import { EventId, eventsOf } from '../../cubes/events';
import { FilterField, FilterSheet } from '../../filters/filter-sheet';
import { formatResult } from '../../solves/solve-time';
import { SolvesService } from '../../solves/solves.service';
import { Icon } from '../../ui/icon/icon';
import { SESSION_CHOICE } from '../session-choice';

export type SessionField = 'cube' | 'event' | 'session';

// Picks the cube, its event and the session. Every tap is recorded at once.
@Component({
  selector: 'app-session-sheet',
  imports: [
    AppLinkPipe,
    CubeIcon,
    EventIcon,
    FilterSheet,
    Icon,
    NgTemplateOutlet,
    RouterLink,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './session-sheet.html',
  styleUrl: './session-sheet.scss',
})
export class SessionSheet {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly transloco = inject(TranslocoService);
  private readonly language = inject(LanguageService).language;
  protected readonly choice = inject(SESSION_CHOICE);
  private readonly sheet = viewChild.required(FilterSheet);

  readonly heading = input.required<string>();
  readonly result = input<string | null>(null);

  protected readonly icons = { check: LucideCheck, all: LucideLayers };
  protected readonly time = formatResult;
  protected readonly fields = computed<FilterField[]>(() => {
    // Read for its change: the names below follow the language.
    this.language();
    const [cube, event, session] = [this.choice.cube(), this.choice.event(), this.choice.session()];
    const text = (key: string): string => this.transloco.translate(key);
    const field = (id: SessionField, value: string): FilterField => ({
      id,
      label: text(`picker.${id}`),
      value,
      ask: text(`picker.ask.${id}`),
    });

    return cube === null || event === null
      ? []
      : [
          field('cube', cube.name ?? text(`puzzles.${cube.puzzle}`)),
          field('event', text(`events.${event.kind}`)),
          field(
            'session',
            session === null ? text('picker.all') : (session.name ?? text('sessions.default')),
          ),
        ];
  });
  protected readonly tallied = computed(() =>
    this.cubes.cubes().map((cube) => ({
      cube,
      ...this.solves.tallyOf(this.cubes.sessions().filter((session) => session.cubeId === cube.id)),
    })),
  );
  protected readonly events = computed(() => {
    const cube = this.choice.cube();

    return cube === null
      ? []
      : eventsOf(cube.puzzle).map((event) => ({
          ...event,
          sessions: this.cubes.sessionsOf(cube.id, event.id).length,
          ...this.solves.tallyOf(this.cubes.sessionsOf(cube.id, event.id)),
        }));
  });
  protected readonly sessions = computed(() => {
    const [cube, event] = [this.choice.cube(), this.choice.event()];

    return cube === null || event === null
      ? []
      : this.cubes
          .sessionsOf(cube.id, event.id)
          .map((session) => ({ session, ...this.solves.tallyOf([session]) }));
  });

  // On the choices of one field, or on every field.
  open(field: SessionField | null): void {
    this.sheet().open(field);
  }

  isOpen(): boolean {
    return this.sheet().isOpen();
  }

  protected pickCube(id: string): void {
    this.choice.selectCube(id);
    this.sheet().done();
  }

  protected pickEvent(id: EventId): void {
    const cube = this.choice.cube();
    if (cube !== null) {
      this.choice.selectEvent(cube.id, id);
      this.sheet().done();
    }
  }

  protected pickSession(id: string | null): void {
    this.choice.select(id);
    this.sheet().done();
  }
}
