import { Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ScrambleGuide } from '../../../shared/cube/scramble-guide';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { onLayer } from '../move-pad';
import { ScramblePreview } from '../scramble-preview';
import { TimerSettingsService } from '../../../core/timer-settings.service';
import { ScrambleState } from './scramble-state.service';

// The scramble to apply, generated or typed, with its drawing or its move pad.
@Component({
  selector: 'app-scramble-bar',
  imports: [TranslocoPipe, ScramblePreview],
  templateUrl: './scramble-bar.html',
  styleUrl: './scramble-bar.scss',
})
export class ScrambleBar {
  readonly focused = input(false);
  readonly previewOpened = output<void>();

  protected readonly scramble = inject(ScrambleState);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly cubes = inject(CubesService);
  protected readonly guide = inject(ScrambleGuide);
  protected readonly onLayer = onLayer;
  protected readonly guidePath = computed(() => this.guide.path()?.join(' ') || null);

  protected onTypedScramble(event: Event): void {
    this.scramble.setTyped((event.target as HTMLTextAreaElement).value);
  }
}
