import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../../core/i18n/app-link.pipe';
import { CubeDrawing } from '../../../shared/cube/cube-drawing';
import {
  AlgorithmSet,
  TrainerCase,
  algorithmSet,
  lookOf,
} from '../../../shared/training/algorithm-sets';
import { FACE_FILLS } from '../../../shared/training/case-fills';
import { startOf } from '../../../shared/training/case-start';
import { DrillsService } from '../../../shared/training/drills.service';
import { focusOnStep } from '../../../shared/training/slot-look';
import { Goal, setToLearn } from './pace-advice';
import { StepTarget, stepTargets } from './step-times';

// A phone shows them on one line.
const SHOWN_CASES = 4;

// The one thing to work on now: its next cases, or a habit to take.
@Component({
  selector: 'app-pace-work',
  imports: [AppLinkPipe, CubeDrawing, RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pace-work.html',
  styleUrl: './pace-work.scss',
})
export class PaceWork {
  private readonly drills = inject(DrillsService);

  readonly goal = input.required<Goal>();
  // Named where its advice is not written yet.
  readonly subject = input('');
  // The steps timed here are those of CFOP.
  readonly timed = input(false);

  protected readonly colours = FACE_FILLS;
  protected readonly targets = computed<readonly StepTarget[]>(() =>
    this.timed() ? stepTargets(this.goal()) : [],
  );
  // Null for a habit: it adds no case.
  protected readonly learnt = computed(() => {
    const id = setToLearn(this.goal());
    if (id === null) {
      return null;
    }
    const { cases } = algorithmSet(id);
    const count = cases.filter((each) => this.drills.progressOf(each.id).state === 'known').length;

    return { count, total: cases.length, part: (count / cases.length) * 100 };
  });
  private readonly pictured = computed<{ set: AlgorithmSet; cases: TrainerCase[] } | null>(() => {
    const [{ set: id }, toLearn] = [this.goal(), setToLearn(this.goal())];
    if (id === null) {
      return null;
    }
    const set = algorithmSet(id);

    return {
      set,
      cases: toLearn === null ? [] : this.drills.newCases(set).slice(0, SHOWN_CASES),
    };
  });
  protected readonly cases = resource({
    params: () => this.pictured() ?? undefined,
    loader: ({ params: { set, cases } }) =>
      Promise.all(
        cases.map(async (each) => ({
          id: each.id,
          name: each.id.startsWith('pll/') ? `${each.name}-perm` : each.name,
          facelets: focusOnStep(lookOf(set, each), each, await startOf(each.algorithms[0])),
        })),
      ),
  });
  protected readonly next = computed(() => this.pictured()?.cases.at(0) ?? null);
}
