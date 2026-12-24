import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventId, eventById } from '../../../shared/cubes/events';
import { CsTimerSession, parseCsTimer } from './cstimer';
import { CsTimerImportService, ImportReport } from './cstimer-import.service';

const NEW = 'new';
const SKIP = 'skip';

interface Row {
  session: CsTimerSession;
  // A trainer goes to the 3x3x3, if the user imports it at all.
  event: EventId;
  // A cube id, NEW or SKIP.
  cube: string;
  // A session id or NEW.
  target: string;
}

// The steps of a csTimer import: the file, where each of its sessions goes, then what came in.
@Component({
  selector: 'app-cstimer-import',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './cstimer-import.html',
  styleUrl: './cstimer-import.scss',
})
export class CsTimerImport {
  protected readonly language = inject(LanguageService).language;
  private readonly cubes = inject(CubesService);
  private readonly importer = inject(CsTimerImportService);

  protected readonly NEW = NEW;
  protected readonly SKIP = SKIP;
  protected readonly fileName = signal<string | null>(null);
  protected readonly invalid = signal(false);
  protected readonly rows = signal<Row[]>([]);
  protected readonly phase = signal<'choose' | 'importing' | 'done' | 'failed'>('choose');
  protected readonly report = signal<ImportReport | null>(null);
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

    const sessions = parseCsTimer(await file.text());
    this.fileName.set(file.name);
    this.invalid.set(sessions === null);
    this.rows.set((sessions ?? []).map((session) => this.defaultRow(session)));
  }

  protected cubesFor(row: Row): { id: string; name: string | null; puzzle: string }[] {
    const puzzle = eventById(row.event).puzzle;

    return this.cubes.cubes().filter((cube) => cube.puzzle === puzzle);
  }

  protected sessionsFor(row: Row): { id: string; name: string | null }[] {
    return row.cube === NEW || row.cube === SKIP ? [] : this.cubes.sessionsOf(row.cube, row.event);
  }

  protected setCube(index: number, cube: string): void {
    this.update(index, (row) => ({ ...row, cube, target: this.firstSession(cube, row.event) }));
  }

  protected setTarget(index: number, target: string): void {
    this.update(index, (row) => ({ ...row, target }));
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
  private defaultRow(session: CsTimerSession): Row {
    const event = session.event ?? '333';
    const puzzle = eventById(event).puzzle;
    const same = this.cubes
      .cubes()
      .find(
        (cube) => cube.puzzle === puzzle && cube.name?.toLowerCase() === session.name.toLowerCase(),
      );
    const cube = session.event === null ? SKIP : (same?.id ?? NEW);

    return { session, event, cube, target: this.firstSession(cube, event) };
  }

  private firstSession(cube: string, event: EventId): string {
    return cube === NEW || cube === SKIP ? NEW : (this.cubes.sessionsOf(cube, event)[0]?.id ?? NEW);
  }

  private update(index: number, change: (row: Row) => Row): void {
    this.rows.update((rows) => rows.map((row, at) => (at === index ? change(row) : row)));
  }
}
