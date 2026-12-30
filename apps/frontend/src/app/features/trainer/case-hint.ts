import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconPencil } from '@tabler/icons-angular';
import { Icon } from '../../shared/ui/icon/icon';
import { AlgorithmSet, TrainerCase, lookOf } from '../../shared/training/algorithm-sets';
import { edgeShape, orientedCorners, permutationLook } from '../../shared/training/case-look';
import { CaseNotesService } from '../../shared/training/case-notes.service';
import { CasePicture } from './case-picture';
import { startOf } from '../../shared/training/case-start';
import { LastLayer, caseOf } from '../../shared/training/last-layer';
import { SlotLook, slotLook } from '../../shared/training/slot-look';
import { CaseNames } from './case-names.service';

// How to recognise a case: what its stickers show, until the user puts it in their own words.
@Component({
  selector: 'app-case-hint',
  imports: [TranslocoPipe, CasePicture, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './case-hint.html',
  styleUrl: './case-hint.scss',
})
export class CaseHint {
  private readonly notes = inject(CaseNotesService);
  private readonly injector = inject(Injector);

  readonly trainerCase = input.required<TrainerCase>();
  readonly set = input.required<AlgorithmSet>();

  protected readonly pencil = IconPencil;
  protected readonly caseLabel = inject(CaseNames).label;
  // Closed when another case comes on screen.
  protected readonly editing = linkedSignal({
    source: () => this.trainerCase().id,
    computation: () => false,
  });
  protected readonly note = computed(() => this.notes.textOf(this.trainerCase().id));
  private readonly look = computed(() =>
    this.trainerCase().translated ? null : lookOf(this.set(), this.trainerCase()),
  );
  protected readonly permutation = computed(() => {
    const layer = this.layer();

    return layer === null || this.look() !== 'permutation' ? null : permutationLook(layer);
  });
  protected readonly orientation = computed(() => {
    const layer = this.layer();
    if (layer === null || this.look() !== 'orientation') {
      return null;
    }

    return {
      edges: edgeShape(layer),
      corners: this.trainerCase().edgesOnly ? null : orientedCorners(layer),
    };
  });

  private readonly layer = signal<LastLayer | null>(null);
  protected readonly slot = signal<SlotLook | null>(null);
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');
  private readonly pencilButton = viewChild<ElementRef<HTMLButtonElement>>('pencilButton');

  constructor() {
    void this.notes.load();
    effect(() => {
      const algorithm = this.trainerCase().algorithms[0];
      const look = this.look();
      const current = (): boolean => algorithm === this.trainerCase().algorithms[0];
      this.layer.set(null);
      this.slot.set(null);
      if (look === 'two-layers') {
        void startOf(algorithm).then((facelets) => {
          if (current()) {
            this.slot.set(slotLook(facelets));
          }
        });
      } else if (look !== null) {
        void caseOf(algorithm).then((layer) => {
          if (current()) {
            this.layer.set(layer);
          }
        });
      }
    });
  }

  protected edit(): void {
    this.editing.set(true);
    afterNextRender(() => this.field()?.nativeElement.focus(), { injector: this.injector });
  }

  protected async save(text: string): Promise<void> {
    await this.notes.write(this.trainerCase().id, text);
    this.close();
  }

  protected close(): void {
    this.editing.set(false);
    afterNextRender(() => this.pencilButton()?.nativeElement.focus(), { injector: this.injector });
  }
}
