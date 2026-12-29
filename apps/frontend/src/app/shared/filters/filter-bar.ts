import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconChevronDown } from '@tabler/icons-angular';
import { Icon } from '../ui/icon/icon';

// On a phone, every choice of the page in one button: the main one, then the others under it.
@Component({
  selector: 'app-filter-bar',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="filter-bar" aria-haspopup="dialog" (click)="opened.emit()">
      <ng-content />
      <span class="filter-bar__text">
        <span class="filter-bar__name">{{ name() }}</span>
        <span class="visually-hidden">, </span>
        <span class="filter-bar__detail">{{ detail() }}</span>
        <span class="visually-hidden">, {{ label() }}</span>
      </span>
      <app-icon class="filter-bar__chevron" [icon]="chevron" />
    </button>
  `,
  styleUrl: './filter-bar.scss',
})
export class FilterBar {
  readonly name = input.required<string>();
  readonly detail = input.required<string>();
  // What the button does, for screen readers.
  readonly label = input.required<string>();
  readonly opened = output();

  protected readonly chevron = IconChevronDown;
}
