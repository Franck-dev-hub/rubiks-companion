import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NOW } from '../../core/clock';
import { UndoService } from '../../core/undo.service';
import { UndoToast } from '../../core/undo-toast';
import { SolvesService } from '../solves/solves.service';
import { Cube, Face, FaceColours, STICKER_COLOURS, Session, StickerColour } from './cube';
import {
  FACES,
  PALETTE,
  STANDARD_STICKERS,
  hasFaces,
  parseColour,
  standardColours,
} from './colour';
import { fitsShape, regionsOf } from './puzzle-shape';
import { CubeIcon } from './cube-icon';
import { CubesService } from './cubes.service';
import { EventId, PUZZLES, Puzzle, WcaEvent, eventById, eventsOf, mainEventOf } from './events';

export const NAME_MAX_LENGTH = 40;

// Picks the cube, event and session the timer records into, and creates sessions and cubes.
@Component({
  selector: 'app-picker-sheet',
  imports: [TranslocoPipe, CubeIcon, UndoToast, CdkDropList, CdkDrag, CdkDragHandle],
  templateUrl: './picker-sheet.html',
  styleUrl: './picker-sheet.scss',
})
export class PickerSheet {
  protected readonly cubes = inject(CubesService);
  protected readonly solves = inject(SolvesService);
  private readonly undo = inject(UndoService);
  private readonly now = inject(NOW);
  private readonly transloco = inject(TranslocoService);

  protected readonly step = signal<'pick' | 'new-session' | 'add-cube' | 'session' | 'cube'>(
    'pick',
  );
  // The list whose order is being changed, with arrows in place of the options.
  protected readonly reordering = signal<'cubes' | 'sessions' | null>(null);
  protected readonly cubeId = signal<string | null>(null);
  protected readonly eventId = signal<EventId | null>(null);
  // The session whose options are open.
  protected readonly editing = signal<Session | null>(null);
  // The cube whose options are open.
  protected readonly editingCube = signal<Cube | null>(null);
  // The cube's colours and icon while they are edited, saved with its name.
  protected readonly faceColours = signal<FaceColours | null>(null);
  protected readonly iconSquares = signal<string[] | null>(null);
  protected readonly face = signal<Face>('F');
  protected readonly brush = signal(PALETTE[1].hex);
  protected readonly colourText = signal('');
  protected readonly colourInvalid = signal(false);
  protected readonly faces = FACES;
  protected readonly palette = PALETTE;
  protected readonly hasFaces = hasFaces;

  // A face shows its own colour, else the theme's sticker, so a default cube follows light and dark.
  protected faceColour(face: Face): string {
    return this.faceColours()?.[face] ?? `var(--sticker-${STANDARD_STICKERS[face]})`;
  }

  protected readonly faceHex = computed(
    () => (this.faceColours() ?? standardColours())[this.face()],
  );
  // The areas of the puzzle's icon with the colour each is painted in.
  protected readonly areas = computed(() => {
    const cube = this.editingCube();
    const regions = cube === null ? [] : regionsOf(cube.puzzle);
    const painted = this.iconSquares();

    return regions.map((path, index) => ({
      path,
      colour: painted?.[index] ?? this.faceColour('F'),
    }));
  });
  // The brushes: the cube's own colours first, then the rest of the palette.
  protected readonly brushes = computed(() => {
    const own = Object.values(this.faceColours() ?? standardColours());

    return [...new Set([...own, ...PALETTE.map((colour) => colour.hex)])];
  });

  // A cube takes its sessions and solves with it: a second tap confirms.
  protected readonly confirmingDelete = signal(false);

  protected readonly name = signal('');
  protected readonly colour = signal<StickerColour>('blue');
  protected readonly puzzle = signal<Puzzle>('333');
  protected readonly smart = signal(false);

  protected readonly puzzles = PUZZLES;
  protected readonly colours = STICKER_COLOURS;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;

  protected readonly cube = computed(
    () => this.cubes.cubes().find((cube) => cube.id === this.cubeId()) ?? null,
  );
  protected readonly events = computed<WcaEvent[]>(() => {
    const cube = this.cube();

    return cube === null ? [] : eventsOf(cube.puzzle);
  });
  protected readonly sessions = computed(() => {
    const cubeId = this.cubeId();
    const eventId = this.eventId();
    if (cubeId === null || eventId === null) {
      return [];
    }

    return this.cubes
      .sessionsOf(cubeId, eventId)
      .map((session) => ({ session, count: this.solves.counts().get(session.id) ?? 0 }));
  });
  // The other sessions of the cube that already wear a colour, so a new one can tell itself apart.
  protected readonly colourUsers = computed(() => {
    const users = new Map<StickerColour, string | null>();
    for (const session of this.cubes.sessions()) {
      if (session.cubeId === this.cubeId() && !users.has(session.colour)) {
        users.set(session.colour, session.name);
      }
    }

    return users;
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  // A cube keeps at least one session: deleting the last one is deleting the cube.
  protected readonly canDelete = computed(() => {
    const editing = this.editing();

    return (
      editing !== null &&
      this.cubes
        .sessions()
        .some((session) => session.cubeId === editing.cubeId && session.id !== editing.id)
    );
  });

  // What deleting the cube takes with it, for the button to say.
  protected readonly cubeContents = computed(() => {
    const cube = this.editingCube();
    const sessions = this.cubes.sessions().filter((session) => session.cubeId === cube?.id);
    const counts = this.solves.counts();

    return {
      sessions: sessions.length,
      colours: sessions.slice(0, 4).map((session) => session.colour),
      solves: sessions.reduce((sum, session) => sum + (counts.get(session.id) ?? 0), 0),
    };
  });
  // The app always keeps a cube to record into.
  protected readonly canDeleteCube = computed(() => this.cubes.cubes().length > 1);

  open(): void {
    const session = this.cubes.session();
    this.cubeId.set(session?.cubeId ?? null);
    this.eventId.set(session?.event ?? null);
    this.step.set('pick');
    this.reordering.set(null);
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  // A cube opens on the event of its first session, else its main event.
  // The session last used on the cube loads at once, so one tap is enough.
  protected pickCube(cube: Cube): void {
    const last = this.cubes.lastSessionOf(cube.id);
    this.cubeId.set(cube.id);
    this.pickEvent(last?.event ?? mainEventOf(cube.puzzle));
  }

  protected pickEvent(event: EventId): void {
    const cubeId = this.cubeId();
    this.eventId.set(event);
    const last = cubeId === null ? null : this.cubes.lastSessionOf(cubeId, event);
    if (last !== null) {
      this.cubes.select(last.id);
    }
  }

  // Every solve is already in memory: a session loads at once, and the sheet stays to switch again.
  protected pickSession(session: Session): void {
    this.cubes.select(session.id);
  }

  // An event without a session gets a default one, so starting always has somewhere to record.
  protected async start(): Promise<void> {
    const cubeId = this.cubeId();
    const eventId = this.eventId();
    if (cubeId !== null && eventId !== null) {
      const session = await this.cubes.addSession(cubeId, eventId, null, this.freeColour());
      this.cubes.select(session.id);
    }
    this.close();
  }

  protected toggleReorder(list: 'cubes' | 'sessions'): void {
    this.reordering.set(this.reordering() === list ? null : list);
  }

  protected async moveCube(from: number, to: number): Promise<void> {
    await this.cubes.reorderCubes(from, to);
  }

  protected async moveSession(from: number, to: number): Promise<void> {
    const cubeId = this.cubeId();
    const eventId = this.eventId();
    if (cubeId !== null && eventId !== null) {
      await this.cubes.reorderSessions(cubeId, eventId, from, to);
    }
  }

  protected async dropCube(drop: CdkDragDrop<unknown>): Promise<void> {
    await this.moveCube(drop.previousIndex, drop.currentIndex);
  }

  protected async dropSession(drop: CdkDragDrop<unknown>): Promise<void> {
    await this.moveSession(drop.previousIndex, drop.currentIndex);
  }

  protected showCube(cube: Cube): void {
    this.editingCube.set(cube);
    this.confirmingDelete.set(false);
    this.faceColours.set(cube.colours);
    this.iconSquares.set(fitsShape(cube.puzzle, cube.icon) ? cube.icon : null);
    this.face.set('F');
    this.colourText.set('');
    this.colourInvalid.set(false);
    this.name.set(cube.name ?? '');
    this.smart.set(cube.smart);
    this.step.set('cube');
  }

  protected async saveCube(): Promise<void> {
    const cube = this.editingCube();
    if (cube !== null) {
      await this.cubes.updateCube(cube.id, {
        name: this.cleanName(),
        smart: this.smart(),
        colours: this.faceColours(),
        icon: this.iconSquares(),
      });
    }
    this.step.set('pick');
  }

  // Its sessions and solves go with it, at the same time, so undo brings back exactly those.
  protected async removeCube(): Promise<void> {
    const cube = this.editingCube();
    if (cube === null || !this.canDeleteCube() || !this.confirmingDelete()) {
      return;
    }

    const at = this.now();
    await this.solves.removeCube(cube.id, at);
    await this.cubes.removeCube(cube.id, at);
    this.undo.offer({
      message: 'undo.cubeDeleted',
      params: { name: cube.name ?? this.transloco.translate(`puzzles.${cube.puzzle}`) },
      undo: async () => {
        await this.cubes.restoreCube(cube.id, at);
        await this.solves.restoreCube(cube.id, at);
      },
    });
    if (this.cubeId() === cube.id) {
      const session = this.cubes.session();
      this.cubeId.set(session?.cubeId ?? null);
      this.eventId.set(session?.event ?? null);
    }
    this.step.set('pick');
  }

  protected pickFace(face: Face): void {
    this.face.set(face);
    this.colourText.set('');
    this.colourInvalid.set(false);
  }

  protected setFaceColour(hex: string): void {
    this.faceColours.set({ ...(this.faceColours() ?? standardColours()), [this.face()]: hex });
  }

  protected onColourPicker(event: Event): void {
    this.setFaceColour((event.target as HTMLInputElement).value);
    this.colourText.set('');
    this.colourInvalid.set(false);
  }

  protected onColourText(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    const hex = parseColour(text);
    this.colourText.set(text);
    this.colourInvalid.set(hex === null && text.trim() !== '');
    if (hex !== null) {
      this.setFaceColour(hex);
    }
  }

  protected paint(index: number): void {
    const front = (this.faceColours() ?? standardColours()).F;
    const squares = [...(this.iconSquares() ?? Array<string>(this.areas().length).fill(front))];
    squares[index] = this.brush();
    this.iconSquares.set(squares);
  }

  protected showSession(session: Session): void {
    this.editing.set(session);
    this.name.set(session.name ?? '');
    this.step.set('session');
  }

  protected async renameSession(): Promise<void> {
    const editing = this.editing();
    if (editing !== null) {
      await this.cubes.renameSession(editing.id, this.cleanName());
    }
    this.step.set('pick');
  }

  // Its solves go with it, at the same time, so undo brings back exactly those.
  protected async removeSession(): Promise<void> {
    const editing = this.editing();
    if (editing === null || !this.canDelete()) {
      return;
    }

    const at = this.now();
    await this.solves.removeSession(editing.id, at);
    await this.cubes.removeSession(editing.id, at);
    this.undo.offer({
      message: editing.name === null ? 'undo.defaultSessionDeleted' : 'undo.sessionDeleted',
      params: { name: editing.name },
      undo: async () => {
        await this.cubes.restoreSession(editing.id);
        await this.solves.restoreSession(editing.id, at);
      },
    });
    this.step.set('pick');
  }

  protected showNewSession(): void {
    this.name.set('');
    this.colour.set(this.freeColour());
    this.step.set('new-session');
  }

  protected async createSession(): Promise<void> {
    const cubeId = this.cubeId();
    const eventId = this.eventId();
    if (cubeId === null || eventId === null) {
      return;
    }

    const session = await this.cubes.addSession(cubeId, eventId, this.cleanName(), this.colour());
    this.cubes.select(session.id);
    this.step.set('pick');
  }

  protected showAddCube(): void {
    this.name.set('');
    this.puzzle.set('333');
    this.smart.set(false);
    this.step.set('add-cube');
  }

  // Back on the list with the new cube and its first session picked, ready to start.
  protected async addCube(): Promise<void> {
    const cube = await this.cubes.addCube(this.cleanName(), this.puzzle(), this.smart());
    this.pickCube(cube);
    this.step.set('pick');
  }

  protected onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected eventName(event: EventId): string {
    return `events.${eventById(event).kind}`;
  }

  protected readonly unofficial = computed(() => {
    const eventId = this.eventId();

    return eventId !== null && !eventById(eventId).official;
  });

  protected eventLabel(): string {
    const eventId = this.eventId();

    return eventId === null ? '' : `puzzles.${eventById(eventId).puzzle}`;
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }

  private cleanName(): string | null {
    const name = this.name().trim().slice(0, NAME_MAX_LENGTH);

    return name === '' ? null : name;
  }

  private freeColour(): StickerColour {
    return this.colours.find((colour) => !this.colourUsers().has(colour)) ?? 'blue';
  }
}
