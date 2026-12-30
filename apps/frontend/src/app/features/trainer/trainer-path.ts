import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { TablerIcon, IconCheck, IconGrid3x3, IconRoute, IconIcons } from '@tabler/icons-angular';
import { LanguageService } from '../../core/i18n/language.service';
import { FilterBar } from '../../shared/filters/filter-bar';
import { FilterField, FilterSheet } from '../../shared/filters/filter-sheet';
import { Icon } from '../../shared/ui/icon/icon';
import {
  ALGORITHM_SETS,
  AlgorithmSet,
  METHOD_LEVEL,
  Method,
  stepOf,
} from '../../shared/training/algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService } from '../../shared/training/drills.service';
import { LevelName } from './level-name';
import { TrainerFavouritesService } from './trainer-favourites.service';
import { TrainerPin } from './trainer-pin';
import { DRILLED_METHODS, TrainerMethodService } from './trainer-method.service';

type TrainerField = 'puzzle' | 'method' | 'set';

// Where the user is in the trainer: the puzzle, the method, the set. Each part opens its choices.
@Component({
  selector: 'app-trainer-path',
  imports: [CasePicture, FilterBar, FilterSheet, Icon, LevelName, TrainerPin, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trainer-path.html',
  styleUrl: './trainer-path.scss',
})
export class TrainerPath {
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);
  private readonly injector = inject(Injector);
  private readonly drills = inject(DrillsService);
  private readonly favourites = inject(TrainerFavouritesService);
  private readonly sheet = viewChild.required(FilterSheet);
  private readonly transloco = inject(TranslocoService);
  private readonly choice = inject(TrainerMethodService);

  readonly set = input<AlgorithmSet | null>(null);
  // The sets to pick from, given back by `picked`: null for all of them, each opening its page.
  readonly offered = input<readonly AlgorithmSet[] | null>(null);
  // What else the page shows a choice of, for the bar of a phone.
  readonly extra = input<string | null>(null);
  // What the page shows with these choices, as "12 sets".
  readonly result = input<string | null>(null);
  readonly picked = output<AlgorithmSet>();

  // Its own when it only picks: the method of the trainer stays as the user left it.
  private readonly ownMethod = signal<Method | null>(null);
  protected readonly chosenMethod = computed(() =>
    this.offered() === null ? this.choice.method() : this.ownMethod(),
  );

  protected readonly checkIcon = IconCheck;
  protected readonly fieldIcons = {
    puzzle: IconGrid3x3,
    method: IconRoute,
    set: IconIcons,
  };
  // The set on screen may belong to other methods than the one chosen before.
  protected readonly method = computed(() => {
    const [method, set] = [this.chosenMethod(), this.set()];

    return set === null || method === null || set.methods.includes(method) ? method : null;
  });
  protected readonly fields = computed<FilterField[]>(() => {
    // Read for its change: the names below follow the language.
    this.language.language();
    const [method, set] = [this.chosenMethod(), this.set()];
    const text = (key: string): string => this.transloco.translate(key);
    const field = (id: TrainerField, value: string): FilterField => ({
      id,
      label: text(`trainer.field.${id}`),
      value,
      ask: text(`trainer.path.${id}`),
    });

    return [
      field('puzzle', '3x3'),
      field('method', text(method === null ? 'trainer.field.all' : `trainer.method.${method}`)),
      field('set', text(set === null ? 'trainer.field.all' : `trainer.sets.${set.id}.name`)),
    ];
  });
  protected readonly detail = computed(() => {
    const [method, extra] = [this.method(), this.extra()];
    if (method !== null) {
      return ['3x3', this.transloco.translate(`trainer.method.${method}`), extra]
        .filter(Boolean)
        .join(', ');
    }

    // Two dates leave no room for "every method", which narrows nothing down.
    return `3x3, ${extra ?? this.transloco.translate('trainer.allMethods').toLocaleLowerCase(this.language.language())}`;
  });
  protected readonly methods = computed(() =>
    this.favourites
      .pinned(DRILLED_METHODS, (method) => method)
      .map((method) => ({
        method,
        level: METHOD_LEVEL[method],
        sets: this.setsOf(method),
      }))
      .filter(({ sets }) => sets.length > 0),
  );
  protected readonly sets = computed(() =>
    this.favourites
      .pinned(this.setsOf(this.chosenMethod()), (set) => set.id)
      .map((set) => ({
        set,
        step: stepOf(set, this.chosenMethod()),
        known: set.cases.filter((each) => this.drills.progressOf(each.id).state === 'known').length,
      })),
  );

  protected open(field: TrainerField | null): void {
    this.sheet().open(field);
  }

  protected iconOf(field: string): TablerIcon {
    return this.fieldIcons[field as TrainerField];
  }

  protected pickPuzzle(): void {
    this.sheet().done();
  }

  // The line moves to its new place, which takes the focus away.
  protected followPin(pin: HTMLElement): void {
    afterNextRender(() => pin.querySelector('button')?.focus(), { injector: this.injector });
  }

  protected pickMethod(method: Method | null): void {
    (this.offered() === null ? this.choice.method : this.ownMethod).set(method);
    this.sheet().done();
  }

  protected pickSet(set: AlgorithmSet | null): void {
    if (this.offered() !== null) {
      if (set !== null) {
        this.picked.emit(set);
      }
      this.sheet().done();

      return;
    }
    this.sheet().close();
    void this.router.navigate([
      '/',
      this.language.language(),
      'trainer',
      ...(set === null ? [] : [set.id]),
    ]);
  }

  private setsOf(method: Method | null): AlgorithmSet[] {
    return (this.offered() ?? ALGORITHM_SETS).filter(
      (set) => method === null || set.methods.includes(method),
    );
  }
}
