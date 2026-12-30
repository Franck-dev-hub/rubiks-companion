import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconSettings } from '@tabler/icons-angular';
import { CubeNet } from '../../shared/cube/cube-net';
import { ScrambleGuide } from '../../shared/cube/scramble-guide';
import { CubeView } from '../../shared/cube/cube-view';
import { TimerOptions } from './timer-options';
import { CubeSheet } from '../../shared/cube/cube-sheet';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { NumberedSolve, SolveSheet } from '../../shared/solves/solve-sheet';
import { UndoDeleteService } from '../../shared/solves/undo-delete.service';
import { Solve } from '../../shared/solves/solve';
import { FocusModeService } from '../../core/focus-mode.service';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { CubeStart } from './cube-start.service';
import { ScrambleBar } from './scramble/scramble-bar';
import { ScrambleButton } from './scramble/scramble-button';
import { ScrambleState } from './scramble/scramble-state.service';
import { SessionPath } from '../../shared/session-picker/session-path/session-path';
import {
  SessionField,
  SessionSheet,
} from '../../shared/session-picker/session-sheet/session-sheet';
import { Icon } from '../../shared/ui/icon/icon';
import { PreviewSheet } from './preview-sheet/preview-sheet';
import { StatsPanel } from './stats-panel/stats-panel';
import { TimerClock } from './timer-clock.service';
import { TimerInput } from './timer-input.service';
import { TimerPad } from './timer-pad/timer-pad';
import { TypedTime } from './typed-time/typed-time';
import { TimerSettingsService } from '../../core/timer-settings.service';

@Component({
  selector: 'app-timer-page',
  imports: [
    CubeNet,
    TranslocoPipe,
    SolveSheet,
    SessionPath,
    SessionSheet,
    CubeSheet,
    CubeView,
    TimerOptions,
    Icon,
    PreviewSheet,
    ScrambleBar,
    ScrambleButton,
    TimerPad,
    TypedTime,
    StatsPanel,
  ],
  // The guide and the timer live and die with the page.
  providers: [ScrambleGuide, ScrambleState, TimerClock, CubeStart, TimerInput],
  templateUrl: './timer-page.html',
  styleUrl: './timer-page.scss',
  host: {
    '(document:keydown)': 'input.onKeyDown($event)',
    '(document:keyup)': 'input.onKeyUp($event)',
    // A hold interrupted by the system (app switch, notification shade) must not arm a later tap.
    '(window:blur)': 'clock.cancel()',
  },
})
export class TimerPage {
  protected readonly settingsIcon = IconSettings;
  protected readonly cubes = inject(CubesService);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly smartCube = inject(SmartCubeService);
  protected readonly focusMode = inject(FocusModeService);
  protected readonly scramble = inject(ScrambleState);
  protected readonly clock = inject(TimerClock);
  protected readonly input = inject(TimerInput);
  private readonly undo = inject(UndoDeleteService);
  private readonly changes = inject(ChangeDetectorRef);

  private readonly statsPanel = viewChild.required(StatsPanel);
  private readonly solveSheet = viewChild.required(SolveSheet);
  private readonly sessionSheet = viewChild.required(SessionSheet);
  private readonly cubeSheet = viewChild.required(CubeSheet);
  private readonly cubeView = viewChild.required(CubeView);
  private readonly timerOptions = viewChild.required(TimerOptions);
  // Only there while scrambles are generated.
  private readonly scrambleButton = viewChild(ScrambleButton);
  private readonly previewSheet = viewChild.required(PreviewSheet);
  protected readonly shortcuts = [
    { keys: ['trainer.keys.space'], label: 'shortcuts.timer' },
    { keys: ['N'], label: 'shortcuts.newScramble' },
    { keys: ['←', '→'], label: 'shortcuts.steps' },
    { keys: ['C'], label: 'shortcuts.picker' },
    { keys: ['↑', '↓'], label: 'shortcuts.session' },
    { keys: ['1', '2', '3'], label: 'shortcuts.penalty' },
    { keys: ['Ctrl', 'Z'], label: 'shortcuts.undo' },
    { keys: ['?'], label: 'shortcuts.help' },
    { keys: ['trainer.keys.escape'], label: 'shortcuts.close' },
  ];
  private readonly shortcutsDialog =
    viewChild.required<ElementRef<HTMLDialogElement>>('shortcutsDialog');

  constructor() {
    void inject(SolvesService).load();
    this.focusMode.timing.set(true);
    effect(() => this.focusMode.busy.set(this.clock.focused()));
    inject(DestroyRef).onDestroy(() => {
      this.focusMode.timing.set(false);
      this.focusMode.busy.set(false);
    });
    const sheetOpen = (): boolean => this.sheetOpen();
    inject(CubeStart).guardWith(sheetOpen);
    this.input.bind({
      sheetOpen,
      openShortcuts: () => this.openShortcuts(),
      openPicker: () => this.openPicker('cube'),
    });
  }

  private sheetOpen(): boolean {
    return (
      this.solveSheet().isOpen() ||
      this.sessionSheet().isOpen() ||
      this.cubeSheet().isOpen() ||
      this.previewSheet().isOpen() ||
      this.scrambleButton()?.isOpen() === true ||
      this.cubeView().isOpen() ||
      this.timerOptions().isOpen() ||
      this.shortcutsDialog().nativeElement.hasAttribute('open') ||
      document.querySelector('.account-panel[open]') !== null
    );
  }

  protected refresh(): void {
    this.changes.detectChanges();
  }

  protected openOptions(): void {
    this.clock.cancel();
    this.timerOptions().open();
  }

  protected openCubeView(): void {
    this.clock.cancel();
    this.cubeView().open();
  }

  protected openPreview(): void {
    this.clock.cancel();
    this.previewSheet().open();
  }

  protected openShortcuts(): void {
    this.clock.cancel();
    this.shortcutsDialog().nativeElement.showModal();
  }

  protected openCube(): void {
    this.clock.cancel();
    this.cubeSheet().open();
  }

  protected openSolve(numbered: NumberedSolve): void {
    this.clock.cancel();
    this.solveSheet().open(numbered);
  }

  protected openPicker(field: SessionField | null): void {
    this.clock.cancel();
    this.sessionSheet().open(field);
  }

  protected moveSolves(solves: Solve[]): void {
    this.solveSheet().openMove(solves);
  }

  protected onMoved(): void {
    this.statsPanel().endSelection();
  }

  protected removeSolve(numbered: NumberedSolve): void {
    void this.undo.remove([numbered]);
  }
}
