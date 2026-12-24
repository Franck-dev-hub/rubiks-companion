import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SolvesService } from './solves.service';

// The records a solve set, on one line: those that do not fit, the least telling last, are hidden.
@Component({
  selector: 'app-record-badges',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'record-badges' },
  template: `
    @for (kind of kinds(); track kind) {
      <span class="record-badges__badge" [class]="'record-badges__badge--' + kind">{{
        kind === 'pb' ? 'PB' : kind
      }}</span>
    }
  `,
  styleUrl: './record-badges.scss',
})
export class RecordBadges {
  readonly solveId = input.required<string>();
  private readonly solves = inject(SolvesService);
  protected readonly kinds = computed(() => this.solves.records().get(this.solveId()) ?? []);
}
