import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { formatCentiseconds } from '../../shared/solves/solve-time';
import { ALGORITHM_SETS, AlgorithmSet, TrainerCase } from './algorithm-sets';
import { CasePicture } from './case-picture';
import { DrillsService, NewDrill, SETUP_GENERATOR } from './drills.service';
import { BOX_DELAYS_DAYS, CaseProgress } from './leitner';
import { caseLabel, homeSet } from './library';

type Phase = 'loading' | 'ready' | 'recognising' | 'executing' | 'result' | 'done';

interface Item {
  trainerCase: TrainerCase;
  set: AlgorithmSet;
}

@Component({
  selector: 'app-drill-page',
  imports: [AppLinkPipe, RouterLink, TranslocoPipe, CasePicture],
  templateUrl: './drill-page.html',
  styleUrl: './drill-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeyDown($event)' },
})
export class DrillPage {
  private readonly drills = inject(DrillsService);
  private readonly generateSetup = inject(SETUP_GENERATOR);

  // 'due' reviews the due cases of every set.
  readonly set = input.required<string>();
  // From a case tile: that case alone, again and again.
  readonly caseId = input<string>();

  protected readonly phase = signal<Phase>('loading');
  protected readonly queue = signal<Item[]>([]);
  protected readonly position = signal(0);
  protected readonly total = signal(0);
  protected readonly setup = signal('');
  protected readonly elapsed = signal(0);
  protected readonly recognitionMs = signal(0);
  protected readonly executionMs = signal(0);
  protected readonly outcome = signal<CaseProgress | null>(null);
  protected readonly item = computed(() => this.queue()[this.position()] ?? null);
  protected readonly caseLabel = caseLabel;
  protected readonly target = computed(() => {
    const item = this.item();

    return item === null ? null : this.drills.target(item.set.id);
  });
  protected readonly title = computed(() =>
    this.set() === 'due' ? 'trainer.review' : `trainer.sets.${this.set()}.name`,
  );

  private startedAt = 0;
  private recognisedAt = 0;
  private frame = 0;
  // A failed or slow case comes back once at the end of the review.
  private readonly retried = new Set<string>();

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
    void this.start();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Space' || event.repeat) {
      return;
    }
    // A focused button handles its own Space.
    if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement) {
      return;
    }
    event.preventDefault();
    this.tap(event.timeStamp);
  }

  protected tap(at: number): void {
    switch (this.phase()) {
      case 'ready':
        this.startedAt = at;
        this.phase.set('recognising');
        this.tick();
        break;
      case 'recognising':
        this.recognisedAt = at;
        this.recognitionMs.set(at - this.startedAt);
        this.phase.set('executing');
        break;
      case 'executing':
        cancelAnimationFrame(this.frame);
        this.executionMs.set(at - this.recognisedAt);
        this.elapsed.set(at - this.startedAt);
        this.outcome.set(this.drills.preview(this.newDrill(false)));
        this.phase.set('result');
        break;
    }
  }

  protected async finish(failed: boolean): Promise<void> {
    const item = this.item()!;
    const before = this.drills.progressOf(item.trainerCase.id).box;
    await this.drills.add(this.newDrill(failed));
    const movedUp = this.drills.progressOf(item.trainerCase.id).box > before;
    if (this.caseId() !== undefined) {
      this.queue.update((queue) => [...queue, item]);
    } else if ((failed || !movedUp) && !this.retried.has(item.trainerCase.id)) {
      this.retried.add(item.trainerCase.id);
      this.queue.update((queue) => [...queue, item]);
    }
    this.position.update((position) => position + 1);
    await this.prepare();
  }

  protected time(ms: number | null): string {
    return ms === null ? '-' : formatCentiseconds(Math.floor(ms / 10));
  }

  protected backIn(progress: CaseProgress): number {
    return BOX_DELAYS_DAYS[progress.box];
  }

  private async start(): Promise<void> {
    await this.drills.load();
    const queue = this.buildQueue();
    this.queue.set(queue);
    this.total.set(queue.length);
    await this.prepare();
  }

  private buildQueue(): Item[] {
    if (this.set() === 'due') {
      return [...this.drills.progress()]
        .filter(([, progress]) => progress.due)
        .sort(([, a], [, b]) => a.dueAt! - b.dueAt!)
        .map(([caseId]) => {
          const set = homeSet(caseId);

          return { set, trainerCase: set.cases.find((each) => each.id === caseId)! };
        });
    }
    const set = ALGORITHM_SETS.find((each) => each.id === this.set());
    if (set === undefined) {
      return [];
    }
    const single = set.cases.find((each) => each.id === this.caseId());
    if (single !== undefined) {
      return [{ trainerCase: single, set }];
    }
    const queue = this.drills.queue(set);
    // Nothing due and nothing new: free practice over the whole set.
    const cases = queue.length > 0 ? queue : shuffle(set.cases);

    return cases.map((trainerCase) => ({ trainerCase, set }));
  }

  private async prepare(): Promise<void> {
    const item = this.item();
    if (item === null) {
      this.phase.set('done');

      return;
    }
    this.phase.set('loading');
    this.elapsed.set(0);
    this.setup.set(await this.generateSetup(item.trainerCase.algorithms[0]));
    this.phase.set('ready');
  }

  private newDrill(failed: boolean): NewDrill {
    const item = this.item()!;

    return {
      caseId: item.trainerCase.id,
      setId: item.set.id,
      recognitionMs: this.recognitionMs(),
      executionMs: this.executionMs(),
      failed,
    };
  }

  private tick(): void {
    this.frame = requestAnimationFrame((now) => {
      this.elapsed.set(now - this.startedAt);
      this.tick();
    });
  }
}

function shuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }

  return shuffled;
}
