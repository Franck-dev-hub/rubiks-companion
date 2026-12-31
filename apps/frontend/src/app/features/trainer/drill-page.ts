import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconCalendarEvent, IconEye, IconX } from '@tabler/icons-angular';
import { FocusModeService } from '../../core/focus-mode.service';
import { AppLinkPipe } from '../../core/i18n/app-link.pipe';
import { LanguageService } from '../../core/i18n/language.service';
import { TOUCH_SCREEN } from '../../core/touch-screen';
import { Icon } from '../../shared/ui/icon/icon';
import { ALGORITHM_SETS, TrainerCase } from '../../shared/training/algorithm-sets';
import { CaseCard } from './case-card';
import { CasePicture } from './case-picture';
import { randomCross, randomRest } from './cross-solver';
import { Drill } from '../../core/drill';
import { DrillsService, NewDrill, SETUP_GENERATOR } from '../../shared/training/drills.service';
import { BOX_DELAYS_DAYS, CaseProgress } from '../../shared/training/leitner';
import { CaseNames } from './case-names.service';
import { drillExit } from './drill-exit';
import { filterNamed } from './library';
import { CaseResult, SessionEnd, time } from './session-end';
import { SessionItem, TrainingSessionService } from './training-session.service';

// 'card' shows the case itself: before the first drill of a new one, or when the user asks.
type Phase = 'card' | 'loading' | 'ready' | 'recognising' | 'executing' | 'result' | 'done';

@Component({
  selector: 'app-drill-page',
  imports: [AppLinkPipe, CaseCard, CasePicture, Icon, RouterLink, SessionEnd, TranslocoPipe],
  templateUrl: './drill-page.html',
  styleUrl: './drill-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeyDown($event)' },
})
export class DrillPage {
  private readonly drills = inject(DrillsService);
  private readonly session = inject(TrainingSessionService);
  private readonly generateSetup = inject(SETUP_GENERATOR);
  private readonly router = inject(Router);
  private readonly language = inject(LanguageService);

  // 'due' reviews the due cases of every set.
  readonly set = input.required<string>();
  // From a case's page: that case alone, again and again.
  readonly caseId = input<string>();
  // From the stats: a few cases, each once.
  readonly cases = input<string>();
  readonly filter = input<string>();

  protected readonly icons = { calendar: IconCalendarEvent, card: IconEye, quit: IconX };
  protected readonly phase = signal<Phase>('loading');
  protected readonly queue = signal<SessionItem[]>([]);
  protected readonly position = signal(0);
  protected readonly total = signal(0);
  protected readonly setup = signal('');
  protected readonly elapsed = signal(0);
  protected readonly recognitionMs = signal(0);
  protected readonly executionMs = signal(0);
  protected readonly outcome = signal<CaseProgress | null>(null);
  protected readonly item = computed(() => this.queue()[this.position()] ?? null);
  // A cross is planned, not recognised, and its solution is new at each drill.
  protected readonly isCross = computed(() => this.item()?.set.id === 'cross');
  protected readonly drilled = signal<TrainerCase | null>(null);
  protected readonly driver = inject(TOUCH_SCREEN) ? 'touch' : 'keys';
  protected readonly time = time;
  protected readonly caseLabel = inject(CaseNames).label;
  protected readonly backIn = (progress: CaseProgress) => BOX_DELAYS_DAYS[progress.box];
  // Frozen when the timer stops, before the drill is saved and counts in its own target.
  protected readonly target = signal<number | null>(null);
  protected readonly underTarget = computed(() => {
    const target = this.target();

    return target !== null && this.elapsed() <= target;
  });
  protected readonly saved = signal(0);
  protected readonly exit = computed(() => drillExit(this.set(), this.caseId()));

  protected readonly results = signal<readonly CaseResult[]>([]);
  protected readonly more = computed(() =>
    this.phase() === 'done' && this.caseId() === undefined
      ? this.session.more(
          this.algorithmSet(),
          new Set(this.results().map((each) => each.trainerCase.id)),
          this.shown(),
        )
      : [],
  );
  private readonly algorithmSet = computed(
    () => ALGORITHM_SETS.find((each) => each.id === this.set()) ?? null,
  );
  private readonly shown = computed(() => filterNamed(this.filter()));

  private startedAt = 0;
  private recognisedAt = 0;
  private frame = 0;
  private previousMs: number | null = null;
  // Saved when the timer stops, so leaving the page in any way keeps it.
  private saving: Promise<Drill> | null = null;
  // The first drill of a case counts. Failed or slow, the case comes back once at the end.
  private readonly attempted = new Set<string>();

  constructor() {
    const focusMode = inject(FocusModeService);
    focusMode.timing.set(true);
    inject(DestroyRef).onDestroy(() => {
      focusMode.timing.set(false);
      cancelAnimationFrame(this.frame);
    });
    void this.start();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('textarea, input, dialog')) {
      return;
    }
    // A focused button handles its own Space.
    if (event.code === 'Space' && target?.closest('button, a') == null) {
      event.preventDefault();
      this.space(event.timeStamp);
    } else if (event.key === 'Escape') {
      this.quit();
    } else if (event.key.toLowerCase() === 'r' && this.phase() === 'result') {
      void this.finish(true);
    } else if (event.key.toLowerCase() === 'f' && this.phase() === 'ready') {
      this.showCard();
    }
  }

  private space(at: number): void {
    switch (this.phase()) {
      case 'card':
        this.train();
        break;
      case 'result':
        void this.finish(false);
        break;
      case 'done':
        void this.goOn();
        break;
      default:
        this.tap(at);
    }
  }

  protected showCard(): void {
    this.phase.set('card');
  }

  protected train(): void {
    this.phase.set(this.setup() === '' ? 'loading' : 'ready');
  }

  private quit(): void {
    const [root, ...rest] = this.exit().link;
    void this.router.navigate([`/${this.language.language()}${root}`, ...rest], {
      queryParams: this.exit().params,
    });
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
        this.stop();
        break;
    }
  }

  private stop(): void {
    const { set, trainerCase } = this.item()!;
    this.target.set(this.drills.target(set.id, trainerCase.id));
    this.previousMs = this.drills.lastTimeOf(trainerCase.id);
    this.outcome.set(this.drills.preview(this.newDrill()));
    this.saving = this.drills.add(this.newDrill());
    this.saved.update((saved) => saved + 1);
    this.phase.set('result');
  }

  protected async finish(failed: boolean): Promise<void> {
    // A second press while the drill is being saved would count it twice.
    if (this.phase() !== 'result') {
      return;
    }
    this.phase.set('loading');
    const item = this.item()!;
    const { id } = item.trainerCase;
    const passed = !failed && (this.target() === null || this.underTarget());
    const { previousMs } = this;
    // Failed rewrites the saved drill, so it counts once.
    await this.saving!.then((drill) => (failed ? this.drills.markFailed(drill) : undefined));
    if (this.caseId() !== undefined) {
      this.queue.update((queue) => [...queue, item]);
    } else if (!this.attempted.has(id)) {
      this.attempted.add(id);
      const result = { ...item, passed, timeMs: failed ? null : this.elapsed(), previousMs };
      this.results.update((all) => [...all.filter((each) => each.trainerCase.id !== id), result]);
      if (!passed) {
        this.queue.update((queue) => [...queue, item]);
      }
    }
    this.position.update((position) => position + 1);
    await this.prepare();
  }

  protected async goOn(): Promise<void> {
    const more = this.more();
    if (more.length === 0) {
      return;
    }
    this.attempted.clear();
    this.queue.update((queue) => [...queue, ...more]);
    await this.prepare();
  }

  private async start(): Promise<void> {
    await this.drills.load();
    const queue = this.buildQueue();
    this.queue.set(queue);
    this.total.set(queue.length);
    await this.prepare();
  }

  private buildQueue(): SessionItem[] {
    const set = this.algorithmSet();
    const named = this.session.named(set, this.caseId() ?? this.cases());
    if (named.length > 0) {
      return named;
    }

    return set === null && this.set() !== 'due' ? [] : this.session.queue(set, this.shown());
  }

  private async prepare(): Promise<void> {
    const item = this.item();
    if (item === null) {
      this.phase.set('done');

      return;
    }
    const unseen = this.drills.progressOf(item.trainerCase.id).state === 'new';
    this.phase.set(unseen && this.caseId() === undefined ? 'card' : 'loading');
    this.elapsed.set(0);
    this.setup.set('');
    if (this.isCross()) {
      const solution = await randomCross(item.set.cases.indexOf(item.trainerCase) + 1);
      this.drilled.set({ ...item.trainerCase, algorithms: [solution] });
      this.setup.set(await this.generateSetup(`${solution} ${randomRest()}`, false));
    } else {
      this.drilled.set(item.trainerCase);
      this.setup.set(await this.generateSetup(item.trainerCase.algorithms[0]));
    }
    if (this.phase() === 'loading') {
      this.phase.set('ready');
    }
  }

  private newDrill(): NewDrill {
    const item = this.item()!;

    return {
      caseId: item.trainerCase.id,
      setId: item.set.id,
      recognitionMs: this.recognitionMs(),
      executionMs: this.executionMs(),
      failed: false,
    };
  }

  private tick(): void {
    this.frame = requestAnimationFrame((now) => {
      this.elapsed.set(now - this.startedAt);
      this.tick();
    });
  }
}
