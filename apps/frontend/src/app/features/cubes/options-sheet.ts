/* eslint-disable max-lines */
import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { SheetHandle } from '../../core/sheet-handle';
import { IconPencil } from '@tabler/icons-angular';
import { NOW } from '../../core/clock';
import { UndoService } from '../../core/undo.service';
import { SolvesService } from '../../shared/solves/solves.service';
import {
  Cube,
  CubeFace,
  Face,
  FaceColours,
  STICKER_COLOURS,
  Session,
  StickerColour,
} from '../../shared/cubes/cube';
import {
  PALETTE,
  STICKER_HEX,
  faceLabel,
  facesOf,
  isCubeShaped,
  parseColour,
  standardColours,
  faceFill,
} from '../../shared/cubes/colour';
import { PUZZLE_SHAPES, fitsShape, regionsOf } from '../../shared/cubes/puzzle-shape';
import { digitIndex, faceForKey, gridMove, iconColumns } from '../../shared/cubes/keyboard';
import { CubeIcon } from '../../shared/cubes/cube-icon';
import { CubesService } from '../../shared/cubes/cubes.service';
import { EventId, PUZZLES, Puzzle, eventById } from '../../shared/cubes/events';
import { MethodField } from '../../shared/training/method-field';
import { SolvingMethod, hasMethods } from '../../shared/training/solving-method';
import { Icon } from '../../shared/ui/icon/icon';
import { NET_AREA } from './net-area';
import { focusItem } from './focus-item';

export const NAME_MAX_LENGTH = 40;

// The options of a cube or a session, and the forms that create them.
@Component({
  selector: 'app-options-sheet',
  imports: [SheetHandle, TranslocoPipe, CubeIcon, Icon, MethodField],
  templateUrl: './options-sheet.html',
  styleUrl: './options-sheet.scss',
})
export class OptionsSheet {
  protected readonly cubes = inject(CubesService);
  protected readonly solves = inject(SolvesService);
  private readonly undo = inject(UndoService);
  private readonly now = inject(NOW);
  private readonly transloco = inject(TranslocoService);
  protected readonly step = signal<'new-session' | 'add-cube' | 'session' | 'cube'>('cube');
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
  protected readonly netArea = NET_AREA;
  protected readonly faceName = computed(() => faceLabel(this.editedPuzzle(), this.face()));

  protected faceColour(face: Face): string {
    return faceFill(this.editedPuzzle(), this.faceColours(), face);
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
  protected readonly method = signal<SolvingMethod | undefined>(undefined);
  protected readonly puzzle = signal<Puzzle>('333');
  protected readonly smart = signal(false);

  // Firefox and Safari have no Web Bluetooth: the cube is marked smart, but pairs in Chrome or Edge.
  protected readonly bluetooth = 'bluetooth' in navigator || window.cubeBluetooth !== undefined;
  protected readonly pencil = IconPencil;
  protected readonly puzzles = PUZZLES;
  protected readonly shapes = PUZZLE_SHAPES;
  protected readonly colours = STICKER_COLOURS;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;

  protected readonly cube = computed(
    () => this.cubes.cubes().find((cube) => cube.id === this.cubeId()) ?? null,
  );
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
  protected readonly canDeleteCube = computed(() => this.cubes.cubes().length > 1);

  openCube(cube: Cube): void {
    this.showCube(cube);
    this.dialog().nativeElement.showModal();
  }

  openSession(session: Session): void {
    this.editing.set(session);
    this.name.set(session.name ?? '');
    this.method.set(session.method);
    this.renaming.set(false);
    this.step.set('session');
    this.dialog().nativeElement.showModal();
  }

  openNewSession(cube: Cube, event: EventId): void {
    this.cubeId.set(cube.id);
    this.method.set(undefined);
    this.eventId.set(event);
    this.name.set('');
    this.colour.set(this.cubes.freeColour(cube.id));
    this.step.set('new-session');
    this.dialog().nativeElement.showModal();
  }

  openAddCube(): void {
    this.name.set('');
    this.puzzle.set('333');
    this.smart.set(false);
    this.step.set('add-cube');
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  private showCube(cube: Cube): void {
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
    this.close();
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
    this.close();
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
      focusItem(event, '.options-sheet__area', index);
    }
  }

  protected paint(index: number): void {
    const squares = [
      ...(this.iconSquares() ?? Array<string>(this.areas().length).fill(STICKER_HEX.white)),
    ];
    squares[index] = this.brush();
    this.iconSquares.set(squares);
  }

  protected async renameSession(): Promise<void> {
    const editing = this.editing();
    if (editing !== null) {
      await this.cubes.editSession(editing.id, { name: this.cleanName(), method: this.method() });
    }
    this.close();
  }

  // Its solves go with it, at the same time, so undo brings back exactly those.
  protected async removeSession(): Promise<void> {
    const editing = this.editing();
    if (editing === null) {
      return;
    }

    const at = this.now();
    await this.solves.removeSession(editing.id, at);
    const replacement = await this.cubes.removeSession(editing.id, at);
    this.undo.offer({
      message: editing.name === null ? 'undo.defaultSessionDeleted' : 'undo.sessionDeleted',
      params: { name: editing.name },
      undo: async () => {
        await this.cubes.restoreSession(editing.id);
        await this.solves.restoreSession(editing.id, at);
        if (replacement !== null && !this.solves.counts().has(replacement.id)) {
          await this.cubes.removeSession(replacement.id, this.now());
        }
      },
    });
    this.close();
  }

  protected async createSession(): Promise<void> {
    const cubeId = this.cubeId();
    const eventId = this.eventId();
    if (cubeId === null || eventId === null) {
      return;
    }

    const session = await this.cubes.addSession(
      cubeId,
      eventId,
      this.cleanName(),
      this.colour(),
      this.method(),
    );
    this.cubes.select(session.id);
    this.close();
  }

  protected async addCube(): Promise<void> {
    await this.cubes.addCube(this.cleanName(), this.puzzle(), this.smart());
    this.close();
  }

  protected onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected hasMethods(event: EventId): boolean {
    return hasMethods(eventById(event).puzzle);
  }

  protected eventName(event: EventId): string {
    return `events.${eventById(event).kind}`;
  }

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
}
