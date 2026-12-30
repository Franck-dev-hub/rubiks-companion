import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { TOUCH_SCREEN } from '../../core/touch-screen';
import { LEVELS, Level } from '../../shared/training/algorithm-sets';

const EXPLAINED_MS = 2000;

// How hard a set or a method is, in dots: their number says it, not only their colour. The word is in the tooltip,
// or in a bubble for a finger, which has no hover.
@Component({
  selector: 'app-set-level',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(click)': 'explain($event)' },
  template: `
    @let name = 'trainer.level.' + level() | transloco;
    <span class="set-level set-level--{{ level() }}" [title]="name">
      <span aria-hidden="true">{{ dots() }}</span>
      <span class="visually-hidden">{{ name }}</span>
      @if (explained()) {
        <span class="set-level__word" aria-hidden="true">{{ name }}</span>
      }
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

    /* Room for a finger around the dots. */
    .set-level::after {
      position: absolute;
      inset: -8px -4px;
      content: '';
    }

    .set-level__word {
      position: absolute;
      right: 0;
      bottom: calc(100% + 4px);
      z-index: 1;
      padding: 4px 10px;
      border-radius: var(--radius-inner);
      background: var(--color-ink);
      color: var(--color-ground);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: normal;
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
  protected readonly explained = signal(false);
  private readonly touch = inject(TOUCH_SCREEN);

  // The dots sit in a link or a button, which the tap must not follow.
  protected explain(event: Event): void {
    if (!this.touch) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.explained.set(true);
    setTimeout(() => this.explained.set(false), EXPLAINED_MS);
  }
}
