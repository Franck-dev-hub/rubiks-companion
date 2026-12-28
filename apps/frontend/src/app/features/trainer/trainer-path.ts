import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LucideCheck, LucideChevronLeft, LucideX } from '@lucide/angular';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { LanguageService } from '../../core/i18n/language.service';
import { SheetHandle } from '../../core/sheet-handle';
import { focusChoice } from '../../shared/ui/focus-choice';
import { Icon } from '../../shared/ui/icon/icon';
import { ALGORITHM_SETS, AlgorithmSet, METHOD_LEVEL, Method, stepOf } from './algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from './drills.service';
import { LevelName } from './level-name';
import { TrainerFavouritesService } from './trainer-favourites.service';
import { TrainerPin } from './trainer-pin';
import { DRILLED_METHODS, TrainerMethodService } from './trainer-method.service';

type PathLevel = 'puzzle' | 'method' | 'set';

const LEVELS: readonly PathLevel[] = ['puzzle', 'method', 'set'];

// Where the user is in the trainer: the puzzle, the method, the set. Each part opens its level of the tree.
@Component({
  selector: 'app-trainer-path',
  imports: [
    AppLinkPipe,
    CasePicture,
    Icon,
    LevelName,
    RouterLink,
    SheetHandle,
    TrainerPin,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trainer-path.html',
  styleUrl: './trainer-path.scss',
})
export class TrainerPath {
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private readonly drills = inject(DrillsService);
  private readonly favourites = inject(TrainerFavouritesService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly choice = inject(TrainerMethodService);

  readonly set = input<AlgorithmSet | null>(null);
  // The page above, from /trainer: null on the trainer's own page.
  readonly back = input<readonly string[] | null>(null);

  protected readonly icons = { back: LucideChevronLeft, check: LucideCheck, close: LucideX };
  protected readonly level = signal<PathLevel>('puzzle');
  // The set on screen may belong to other methods than the one chosen before.
  protected readonly method = computed(() => {
    const [method, set] = [this.choice.method(), this.set()];

    return set === null || method === null || set.methods.includes(method) ? method : null;
  });
  protected readonly setCount = ALGORITHM_SETS.length;
  protected readonly methods = computed(() =>
    this.favourites
      .pinned(DRILLED_METHODS, (method) => method)
      .map((method) => ({
        method,
        level: METHOD_LEVEL[method],
        sets: setsOf(method),
      })),
  );
  protected readonly sets = computed(() =>
    this.favourites
      .pinned(setsOf(this.choice.method()), (set) => set.id)
      .map((set) => ({
        set,
        step: stepOf(set, this.choice.method()),
        known: set.cases.filter((each) => this.drills.progressOf(each.id).state === 'known').length,
      })),
  );

  protected open(level: PathLevel): void {
    this.show(level);
    // Drawn before it shows: the panel opens on its level instead of folding down to it.
    this.changes.detectChanges();
    this.dialog().nativeElement.showModal();
  }

  // Before the open level: folded to the side. After it: not shown yet.
  protected folded(level: PathLevel): boolean {
    return LEVELS.indexOf(level) < LEVELS.indexOf(this.level());
  }

  protected show(level: PathLevel): void {
    this.level.set(level);
    // The tapped button is gone with its level: the keyboard goes on from the choice in the next one.
    afterNextRender(
      () =>
        focusChoice(
          this.dialog().nativeElement.querySelector(
            '.trainer-tree__level--open .trainer-tree__list',
          ),
        ),
      { injector: this.injector },
    );
  }

  // The line moves to its new place, which takes the focus away.
  protected followPin(pin: HTMLElement): void {
    afterNextRender(() => pin.querySelector('button')?.focus(), { injector: this.injector });
  }

  protected pickMethod(method: Method | null): void {
    this.choice.method.set(method);
    this.show('set');
  }

  protected pickSet(set: AlgorithmSet | null): void {
    this.close();
    void this.router.navigate([
      '/',
      this.language.language(),
      'trainer',
      ...(set === null ? [] : [set.id]),
    ]);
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

function setsOf(method: Method | null): AlgorithmSet[] {
  return ALGORITHM_SETS.filter((set) => method === null || set.methods.includes(method));
}
