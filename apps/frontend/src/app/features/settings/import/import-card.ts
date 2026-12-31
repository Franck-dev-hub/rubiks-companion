import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Cube, NAME_MAX_LENGTH } from '../../../shared/cubes/cube';
import { CubeIcon } from '../../../shared/cubes/cube-icon';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventId, eventById } from '../../../shared/cubes/events';
import { regionsOf } from '../../../shared/cubes/puzzle-shape';
import { rollingAverages, trimOf } from '../../../shared/solves/averages';
import { Result, formatCentiseconds, resultOf } from '../../../shared/solves/solve-time';
import { CsTimerSession } from './cstimer';

export const NEW = 'new';
export const SKIP = 'skip';

export interface ImportRow {
  session: CsTimerSession;
  // A trainer goes to the 3x3x3, if the user imports it at all.
  event: EventId;
  // A cube id, NEW or SKIP.
  cube: string;
  // A session id or NEW.
  target: string;
  // Of the new cube: empty, it takes the csTimer session's.
  name: string;
}

const AVERAGES = [5, 12, 100] as const;

// One csTimer session: a short card, which opens on where its solves go.
@Component({
  selector: 'app-import-card',
  imports: [CubeIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-card.html',
  styleUrl: './import-card.scss',
})
export class ImportCard {
  private readonly saved = inject(CubesService);

  readonly row = input.required<ImportRow>();
  readonly open = input.required<boolean>();
  readonly toggled = output();
  readonly cube = output<string>();
  readonly target = output<string>();
  readonly name = output<string>();

  protected readonly NEW = NEW;
  protected readonly SKIP = SKIP;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;
  private readonly puzzle = computed(() => eventById(this.row().event).puzzle);
  protected readonly cubes = computed(() =>
    this.saved.cubes().filter((cube) => cube.puzzle === this.puzzle()),
  );
  protected readonly sessions = computed(() => {
    const { cube, event } = this.row();

    return cube === NEW || cube === SKIP ? [] : this.saved.sessionsOf(cube, event);
  });
  protected readonly chosen = computed(
    () => this.cubes().find(({ id }) => id === this.row().cube) ?? null,
  );
  protected readonly icon = computed(
    (): Pick<Cube, 'puzzle' | 'icon'> => this.chosen() ?? { puzzle: this.puzzle(), icon: null },
  );
  // One corner in the colour of the app, unless the user painted the cube.
  protected readonly paint = computed(() => {
    const puzzle = this.puzzle();
    // The first piece of a megaminx is its centre.
    const corner = puzzle === 'minx' ? 1 : 0;

    return this.icon().icon === null
      ? regionsOf(puzzle).map((_, index) =>
          index === corner ? 'var(--color-accent)' : 'var(--sticker-white)',
        )
      : null;
  });
  // The best single, then, once open, the best of each average the session is long enough for.
  protected readonly bests = computed(() => {
    const { event, solves } = this.row().session;
    if (event === null) {
      return [];
    }
    const results = solves.map(({ timeMs, penalty }) => resultOf(timeMs, penalty));

    return [
      { kind: 'pb', time: lowest(results) },
      ...(this.open() ? AVERAGES : []).map((count) => ({
        kind: `ao${count}`,
        time: lowest(rollingAverages(count, trimOf(count), results)),
      })),
    ].flatMap(({ kind, time }) =>
      time === null ? [] : [{ kind, time: formatCentiseconds(time) }],
    );
  });
}

function lowest(results: readonly (Result | null)[]): number | null {
  const times = results.filter((result) => typeof result === 'number');

  return times.length > 0 ? times.reduce((a, b) => Math.min(a, b)) : null;
}
