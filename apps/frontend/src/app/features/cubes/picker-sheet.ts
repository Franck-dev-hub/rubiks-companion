import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragStart,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { NOW } from '../../core/clock';
import { UndoService } from '../../core/undo.service';
import { UndoToast } from '../../core/undo-toast';
import { SolvesService } from '../solves/solves.service';
import { Cube, CubeFace, Face, FaceColours, STICKER_COLOURS, Session, StickerColour } from './cube';
import {
  PALETTE,
  STICKER_HEX,
  faceLabel,
  facesOf,
  isCubeShaped,
  parseColour,
  standardColours,
  standardTone,
} from './colour';
import { fitsShape, regionsOf } from './puzzle-shape';
import { digitIndex, faceForKey, gridMove, iconColumns } from './keyboard';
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
  protected readonly arranging = signal(false);
  // A row is being dragged, so the others slide out of its way.
  protected readonly dragging = signal(false);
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
  protected readonly palette = PALETTE;
  private readonly editedPuzzle = computed(() => this.editingCube()?.puzzle ?? '333');
  protected readonly faces = computed(() => {
    const puzzle = this.editedPuzzle();

    return facesOf(puzzle).map((key) => ({ key, label: faceLabel(puzzle, key) }));
  });
  protected readonly cubeShaped = computed(() => isCubeShaped(this.editedPuzzle()));
  // The other puzzles' faces fill rows of four, or one row when fewer.
  protected readonly faceColumns = computed(() =>
    this.cubeShaped() ? null : `repeat(${Math.min(this.faces().length, 4)}, 34px)`,
  );
  // Where each cube face sits in the cross-shaped net.
  protected readonly netArea: Record<Face, string> = {
    U: '1 / 2',
    L: '2 / 1',
    F: '2 / 2',
    R: '2 / 3',
    B: '2 / 4',
    D: '3 / 2',
  };
  protected readonly faceName = computed(() => faceLabel(this.editedPuzzle(), this.face()));

  // A face shows its own colour, else the theme's sticker, so a default cube follows light and dark.
  protected faceColour(face: Face): string {
    return (
      this.faceColours()?.[face] ?? `var(--sticker-${standardTone(this.editedPuzzle(), face)})`
    );
  }

  protected readonly faceHex = computed(
    () => (this.faceColours() ?? standardColours(this.editedPuzzle()))[this.face()],
  );
  // The areas of the puzzle's icon with the colour each is painted in.
  protected readonly areas = computed(() => {
    const cube = this.editingCube();
    const regions = cube === null ? [] : regionsOf(cube.puzzle);
    const painted = this.iconSquares();

    return regions.map((path, index) => ({
      path,
      colour: painted?.[index] ?? 'var(--sticker-white)',
    }));
  });
  protected readonly paletteHexes = PALETTE.map((colour) => colour.hex);
  // The palette, then the colours already painted and the custom brush: the face colours never move it.
  protected readonly brushes = computed(() => [
    ...new Set([...this.paletteHexes, ...(this.iconSquares() ?? []), this.brush()]),
  ]);
  protected readonly brushText = signal('');
  protected readonly brushInvalid = signal(false);
  // Each radio group keeps one stop in the tab order: the checked swatch, else the first.
  protected readonly brushIndex = computed(() => Math.max(0, this.brushes().indexOf(this.brush())));
  protected readonly paletteIndex = computed(() =>
    Math.max(0, this.paletteHexes.indexOf(this.faceHex())),
  );
  // The icon area that holds the tab stop, moved with the arrows.
  protected readonly focusedArea = signal(0);
  // Mirrors each fold's open state, for its style.
  protected readonly iconFoldOpen = signal(false);
  protected readonly coloursFoldOpen = signal(false);

  // A cube takes its sessions and solves with it: a second tap confirms.
  protected readonly confirmingDelete = signal(false);

  protected readonly name = signal('');
  protected readonly colour = signal<StickerColour>('blue');
  protected readonly puzzle = signal<Puzzle>('333');
  protected readonly smart = signal(false);

  // Firefox and Safari have no Web Bluetooth: the cube is marked smart, but pairs in Chrome or Edge.
  protected readonly bluetooth = 'bluetooth' in navigator;
  protected readonly puzzles = PUZZLES;
  protected readonly shapes = Object.fromEntries(
    PUZZLES.map((puzzle) => [puzzle, regionsOf(puzzle)]),
  ) as Record<Puzzle, string[]>;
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
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  protected readonly renaming = signal(false);

  constructor() {
    effect(() => this.nameInput()?.nativeElement.focus());
  }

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
  protected readonly canArrange = computed(
    () => this.cubes.cubes().length > 1 || this.sessions().length > 1,
  );
  protected readonly canDeleteCube = computed(() => this.cubes.cubes().length > 1);

  open(): void {
    const session = this.cubes.session();
    this.cubeId.set(session?.cubeId ?? null);
    this.eventId.set(session?.event ?? null);
    this.step.set('pick');
    this.arranging.set(false);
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

  // The CDK clones the row for the placeholder before this event, so the clone takes its class by hand.
  protected onDragStarted(event: CdkDragStart): void {
    event.source.getPlaceholderElement().classList.add('picker-sheet__session--placeholder');
    this.dragging.set(true);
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
    this.face.set(isCubeShaped(cube.puzzle) ? 'F' : facesOf(cube.puzzle)[0]);
    this.focusedArea.set(0);
    this.iconFoldOpen.set(false);
    this.coloursFoldOpen.set(false);
    this.colourText.set('');
    this.colourInvalid.set(false);
    this.brushText.set('');
    this.brushInvalid.set(false);
    this.name.set(cube.name ?? '');
    this.renaming.set(false);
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
    this.faceColours.set({
      ...(this.faceColours() ?? standardColours(this.editedPuzzle())),
      [this.face()]: hex,
    });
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

  protected pickBrush(hex: string): void {
    this.brush.set(hex);
    this.brushText.set('');
    this.brushInvalid.set(false);
  }

  protected onBrushPicker(event: Event): void {
    this.pickBrush((event.target as HTMLInputElement).value);
  }

  protected onBrushText(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    const hex = parseColour(text);
    this.brushText.set(text);
    this.brushInvalid.set(hex === null && text.trim() !== '');
    if (hex !== null) {
      this.brush.set(hex);
    }
  }

  protected onFaceKey(event: KeyboardEvent): void {
    const colour = digitIndex(event.key);
    if (colour !== null && colour < this.paletteHexes.length) {
      event.preventDefault();
      this.setFaceColour(this.paletteHexes[colour]);
      return;
    }
    const faces = this.faces().map((face) => face.key);
    // The cube's faces turn as in hand and take their letters; the others are read as a grid.
    const face = this.cubeShaped()
      ? faceForKey(event.key, this.face() as CubeFace)
      : faces[gridMove(event.key, faces.indexOf(this.face()), faces.length, 4) ?? -1];
    if (face !== null && face !== undefined) {
      event.preventDefault();
      this.pickFace(face);
      focusItem(event, '[role="radio"]', faces.indexOf(face));
    }
  }

  protected onSwatchKey(event: KeyboardEvent, target: 'brush' | 'face'): void {
    const hexes = target === 'brush' ? this.brushes() : this.paletteHexes;
    const current = target === 'brush' ? this.brushIndex() : this.paletteIndex();
    const index = digitIndex(event.key) ?? gridMove(event.key, current, hexes.length, 4);
    if (index === null || index >= hexes.length) {
      return;
    }
    event.preventDefault();
    if (target === 'brush') {
      this.brush.set(hexes[index]);
    } else {
      this.setFaceColour(hexes[index]);
    }
    focusItem(event, '[role="radio"]', index);
  }

  protected onAreaKey(event: KeyboardEvent): void {
    const brush = digitIndex(event.key);
    if (brush !== null && brush < this.brushes().length) {
      event.preventDefault();
      this.brush.set(this.brushes()[brush]);
      return;
    }
    const count = this.areas().length;
    const index = gridMove(event.key, this.focusedArea(), count, iconColumns(count));
    if (index !== null) {
      event.preventDefault();
      this.focusedArea.set(index);
      focusItem(event, '.picker-sheet__area', index);
    }
  }

  protected paint(index: number): void {
    const squares = [
      ...(this.iconSquares() ?? Array<string>(this.areas().length).fill(STICKER_HEX.white)),
    ];
    squares[index] = this.brush();
    this.iconSquares.set(squares);
  }

  protected showSession(session: Session): void {
    this.editing.set(session);
    this.name.set(session.name ?? '');
    this.renaming.set(false);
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
    if (editing === null) {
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

function focusItem(event: KeyboardEvent, selector: string, index: number): void {
  const group = (event.currentTarget as Element).closest('[role="group"], [role="radiogroup"]');
  group?.querySelectorAll<HTMLElement | SVGElement>(selector)[index]?.focus();
}
