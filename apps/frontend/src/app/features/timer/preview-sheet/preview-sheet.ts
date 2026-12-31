import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconFocusCentered, IconX } from '@tabler/icons-angular';
import { TimerSettingsService } from '../../../core/timer-settings.service';
import { scrambledFacelets } from '../../../shared/cube/cube-pattern';
import { CubeArrows } from '../../../shared/cube/cube-arrows';
import { CubeTurntable } from '../../../shared/cube/cube-turntable';
import { FaceColours } from '../../../shared/cubes/cube';
import { Icon } from '../../../shared/ui/icon/icon';
import { ScrambleState } from '../scramble/scramble-state.service';
import { ScramblePreview } from '../scramble-preview';
import { Thumb } from '../../../shared/thumb/thumb';

// The scrambled puzzle shown large: flat, or in 3D for a 3x3x3.
@Component({
  selector: 'app-preview-sheet',
  imports: [CubeArrows, CubeTurntable, Icon, ScramblePreview, Thumb, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preview-sheet.html',
  styleUrl: './preview-sheet.scss',
})
export class PreviewSheet {
  readonly colours = input<FaceColours | null>(null);
  protected readonly scramble = inject(ScrambleState);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly turntable = viewChild(CubeTurntable);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly icons = { close: IconX, reset: IconFocusCentered };
  protected readonly views = ['flat', '3d'] as const;
  readonly isOpen = signal(false);
  protected readonly solid = computed(() => this.scramble.previewed()?.puzzle === '333');
  protected readonly facelets = resource({
    params: () =>
      this.isOpen() && this.solid() && this.settings.cubeView() === '3d'
        ? this.scramble.previewed()?.scramble
        : undefined,
    loader: ({ params }) => scrambledFacelets(params),
  });

  open(): void {
    this.isOpen.set(true);
    this.dialog().nativeElement.showModal();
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
