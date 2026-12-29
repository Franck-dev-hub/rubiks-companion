import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconEyeOff, IconHandStop, IconBolt } from '@tabler/icons-angular';
import { Icon } from '../ui/icon/icon';
import { EventKind } from './events';

const ICONS = { standard: IconBolt, oh: IconHandStop, bf: IconEyeOff };

// How the puzzle is solved: for speed, one-handed or blindfolded. Its button carries the words.
@Component({
  selector: 'app-event-icon',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-icon class="event-icon__image" [icon]="icon()" />`,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
    }

    .event-icon__image {
      width: var(--event-icon-size, 22px);
      height: var(--event-icon-size, 22px);
    }
  `,
})
export class EventIcon {
  readonly kind = input.required<EventKind>();

  protected readonly icon = computed(() => ICONS[this.kind()]);
}
