import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventId, eventById } from '../../../shared/cubes/events';
import { BackupService } from '../backup/backup.service';
import { CsTimerSession, parseCsTimer } from './cstimer';
import { CsTimerImportService, ImportReport } from './cstimer-import.service';
import { ImportCard, ImportRow, NEW, SKIP } from './import-card';

// One way in for every file: a backup is loaded at once, a csTimer export first asks where its sessions go.
@Component({
  selector: 'app-times-import',
  imports: [ImportCard, TranslocoPipe],
  templateUrl: './times-import.html',
  styleUrl: './times-import.scss',
})
export class TimesImport {
  private readonly cubes = inject(CubesService);
  private readonly importer = inject(CsTimerImportService);
  private readonly backup = inject(BackupService);

  readonly finished = output();

  protected readonly fileName = signal<string | null>(null);
  protected readonly invalid = signal(false);
  protected readonly rows = signal<ImportRow[]>([]);
  // One card open at a time, above the others.
  protected readonly opened = signal<number | null>(null);
  protected readonly order = computed(() => {
    const [opened, places] = [this.opened(), [...this.rows().keys()]];

    return opened === null ? places : [opened, ...places.filter((index) => index !== opened)];
  });
  private readonly cards = viewChildren<ElementRef<HTMLElement>>('card');
  private readonly injector = inject(Injector);
  protected readonly phase = signal<'choose' | 'importing' | 'done' | 'failed'>('choose');
  protected readonly report = signal<ImportReport | null>(null);
  // An object, for a backup that brings no new solve is one too.
  protected readonly restored = signal<{ solves: number } | null>(null);
  protected readonly total = computed(() =>
    this.rows().reduce((sum, row) => sum + row.session.solves.length, 0),
  );
  protected readonly count = computed(() =>
    this.rows()
      .filter((row) => row.cube !== SKIP)
      .reduce((sum, row) => sum + row.session.solves.length, 0),
  );

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file === undefined) {
      return;
    }

    this.fileName.set(file.name);
    this.invalid.set(false);
    this.rows.set([]);
    this.opened.set(null);
    this.phase.set('importing');
    try {
      const content = await file.text();
      const solves = await this.backup.restore(content);
      if (solves !== null) {
        this.restored.set({ solves });
        this.phase.set('done');

        return;
      }
      const sessions = parseCsTimer(content);
      this.invalid.set(sessions === null);
      this.rows.set((sessions ?? []).map((session) => this.defaultRow(session)));
      this.phase.set('choose');
    } catch {
      this.phase.set('failed');
    }
  }

  // The card changes place: the focus and the view follow it.
  protected toggle(index: number): void {
    this.opened.set(this.opened() === index ? null : index);
    afterNextRender(
      () => {
        const card = this.cards()[this.order().indexOf(index)]?.nativeElement;
        card?.querySelector('button')?.focus({ preventScroll: true });
        card?.scrollIntoView({ block: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  protected setCube(index: number, cube: string): void {
    this.update(index, (row) => ({ ...row, cube, target: this.firstSession(cube, row.event) }));
  }

  protected setTarget(index: number, target: string): void {
    this.update(index, (row) => ({ ...row, target }));
  }

  protected setName(index: number, name: string): void {
    this.update(index, (row) => ({ ...row, name }));
  }

  protected async run(): Promise<void> {
    this.phase.set('importing');
    try {
      this.report.set(
        await this.importer.run(
          this.rows()
            .filter((row) => row.cube !== SKIP)
            .map((row) => ({
              session: row.session,
              event: row.event,
              cubeId: row.cube === NEW ? null : row.cube,
              cubeName: row.name.trim() || row.session.name,
              sessionId: row.target === NEW ? null : row.target,
            })),
        ),
      );
      this.phase.set('done');
    } catch {
      this.phase.set('failed');
    }
  }

  // A cube named as the csTimer session is taken as the same one, else a new cube is made.
  private defaultRow(session: CsTimerSession): ImportRow {
    const event = session.event ?? '333';
    const puzzle = eventById(event).puzzle;
    const same = this.cubes
      .cubes()
      .find(
        (cube) => cube.puzzle === puzzle && cube.name?.toLowerCase() === session.name.toLowerCase(),
      );
    const cube = session.event === null ? SKIP : (same?.id ?? NEW);

    return {
      session,
      event,
      cube,
      target: this.firstSession(cube, event),
      name: session.name,
    };
  }

  private firstSession(cube: string, event: EventId): string {
    return cube === NEW || cube === SKIP ? NEW : (this.cubes.sessionsOf(cube, event)[0]?.id ?? NEW);
  }

  private update(index: number, change: (row: ImportRow) => ImportRow): void {
    this.rows.update((rows) => rows.map((row, at) => (at === index ? change(row) : row)));
  }
}
