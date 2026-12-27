import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LEVELS, Level } from './algorithm-sets';

// How hard a set or a method is, in dots: their number says it, not only their colour. The word is in the tooltip.
@Component({
  selector: 'app-set-level',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let name = 'trainer.level.' + level() | transloco;
    <span class="set-level set-level--{{ level() }}" [title]="name">
      <span aria-hidden="true">{{ dots() }}</span>
      <span class="visually-hidden">{{ name }}</span>
    </span>
  `,
  styles: `
    .set-level {
      position: relative;
      display: block;
      padding: 0 8px;
      border-radius: 999px;
      background: var(--level-ground);
      font-size: 10px;
      letter-spacing: 1px;
      line-height: 22px;
      white-space: nowrap;
    }

    .set-level--beginner {
      --level-ground: var(--success-soft);

      color: var(--success);
    }

    .set-level--intermediate {
      --level-ground: var(--accent-soft);

      color: var(--on-accent-soft);
    }

    .set-level--advanced {
      --level-ground: var(--warning-soft);

      color: var(--warning);
    }

    .set-level--expert {
      --level-ground: var(--danger-soft);

      color: var(--danger);
    }
  `,
})
export class SetLevel {
  readonly level = input.required<Level>();

  protected readonly dots = computed(() => {
    const rank = LEVELS.indexOf(this.level()) + 1;

    return '●'.repeat(rank) + '○'.repeat(LEVELS.length - rank);
  });
}
