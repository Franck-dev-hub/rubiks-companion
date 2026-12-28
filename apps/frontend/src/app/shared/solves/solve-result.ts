import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { RecordBadges } from './record-badges';
import { Solve } from './solve';
import { formatSolve } from './solve-time';
import { SolvesService } from './solves.service';

// The widest the tip gets, with its gaps.
const TIP_WIDTH = 220;

// A solve's time in a list, in the colour of the record it set. A tap says which: its badge may lack the room.
@Component({
  selector: 'app-solve-result',
  imports: [RecordBadges, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solve-result.html',
  styleUrl: './solve-result.scss',
})
export class SolveResult {
  private readonly solves = inject(SolvesService);
  private readonly button = viewChild<ElementRef<HTMLElement>>('button');
  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');

  readonly solve = input.required<Solve>();
  // Inside a label, where a button would take the tap.
  readonly still = input(false);

  protected readonly text = computed(() => formatSolve(this.solve()));
  protected readonly records = computed(() => this.solves.records().get(this.solve().id) ?? []);
  protected readonly look = computed(() => {
    const [record] = this.records();
    const { penalty } = this.solve();
    // A record keeps its +2 mark, but the record is the news.
    const look = record ?? (penalty === '+2' ? 'plus-two' : penalty === 'DNF' ? 'dnf' : null);

    return look === null ? '' : `solve-result__time--${look}`;
  });

  // Over the buttons of its own line: the solves around stay in view. On its left where the edge is too close.
  protected place(event: Event): void {
    const [button, tip] = [this.button()?.nativeElement, this.tip()?.nativeElement];
    if ((event as ToggleEvent).newState !== 'open' || !button || !tip) {
      return;
    }
    const { left, right, top, height } = button.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const fits = width - right > TIP_WIDTH;
    tip.style.left = fits ? `${right + 6}px` : 'auto';
    tip.style.right = fits ? 'auto' : `${width - left + 6}px`;
    tip.style.top = `${top + height / 2}px`;
    // It would stay behind while the list moves.
    document.addEventListener('scroll', () => tip.hidePopover(), { capture: true, once: true });
  }
}
