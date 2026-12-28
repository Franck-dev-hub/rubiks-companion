import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { TrainerFavouritesService } from './trainer-favourites.service';

// The star that pins a line of the path's lists.
@Component({
  selector: 'app-trainer-pin',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      class="trainer-pin"
      type="button"
      [class.trainer-pin--on]="on()"
      [attr.aria-pressed]="on()"
      [attr.aria-label]="'trainer.path.pin' | transloco: { name: name() }"
      (click)="toggle()"
    >
      <svg class="trainer-pin__icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
      </svg>
    </button>
  `,
  styleUrl: './trainer-pin.scss',
})
export class TrainerPin {
  private readonly favourites = inject(TrainerFavouritesService);

  readonly id = input.required<string>();
  readonly name = input.required<string>();
  readonly moved = output();

  protected readonly on = computed(() => this.favourites.has(this.id()));

  protected toggle(): void {
    this.favourites.toggle(this.id());
    this.moved.emit();
  }
}
