import { Component, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SolveResult } from '../../../shared/solves/solve-result';
import { Penalty, Solve } from '../../../shared/solves/solve';
import { NumberedSolve } from '../../../shared/solves/solve-sheet';
import { SolvesService } from '../../../shared/solves/solves.service';

// The session's latest solves, each with its penalties at hand.
@Component({
  selector: 'app-latest-solves',
  imports: [SolveResult, TranslocoPipe],
  templateUrl: './latest-solves.html',
  styleUrl: './latest-solves.scss',
})
export class LatestSolves {
  readonly numbered = input.required<NumberedSolve[]>();
  // The desktop column folded to its times.
  readonly collapsed = input(false);
  readonly openSolve = output<NumberedSolve>();

  protected readonly solves = inject(SolvesService);

  protected togglePenalty(solve: Solve, penalty: Exclude<Penalty, 'none'>): void {
    void this.solves.setPenalty(solve.id, solve.penalty === penalty ? 'none' : penalty);
  }
}
