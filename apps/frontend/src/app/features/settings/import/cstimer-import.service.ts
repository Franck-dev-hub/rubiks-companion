import { Injectable, inject } from '@angular/core';
import { v7 as uuidv7 } from 'uuid';
import { NOW } from '../../../core/clock';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { EventId, eventById } from '../../../shared/cubes/events';
import { Solve } from '../../../shared/solves/solve';
import { SolvesService } from '../../../shared/solves/solves.service';
import { checkScrambles } from '../../../shared/scramble/scramble-check';
import { CsTimerSession } from './cstimer';

export interface ImportPlan {
  session: CsTimerSession;
  event: EventId;
  // Null for a new cube, shared by the plans that give it the same name.
  cubeId: string | null;
  cubeName: string;
  // Null for a new session: the default one of a new cube, once, else one named after the csTimer session.
  sessionId: string | null;
}

export interface ImportReport {
  imported: number;
  duplicates: number;
  // Kept without their scramble, which the notation check refused.
  unreadable: number;
}

@Injectable({ providedIn: 'root' })
export class CsTimerImportService {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly now = inject(NOW);

  async run(plans: ImportPlan[]): Promise<ImportReport> {
    const solves: Solve[] = [];
    const created = new Map<string, string>();
    let unreadable = 0;
    for (const plan of plans) {
      const puzzle = eventById(plan.event).puzzle;
      const key = `${puzzle} ${plan.cubeName.toLowerCase()}`;
      const fresh = plan.cubeId === null && !created.has(key);
      if (fresh) {
        created.set(key, (await this.cubes.addCube(plan.cubeName, puzzle, false, false)).id);
      }
      const cubeId = plan.cubeId ?? created.get(key)!;
      const sessionId = plan.sessionId ?? (await this.newSession(plan, cubeId, fresh));
      const scrambles = await checkScrambles(
        puzzle,
        plan.session.solves.map((solve) => solve.scramble),
      );
      const updatedAt = this.now();
      plan.session.solves.forEach((solve, index) => {
        const moves = scrambles[index];
        unreadable += moves === null ? 1 : 0;
        solves.push({
          // Dated by the solve itself, so the id sorts with the solves timed here.
          id: uuidv7({ msecs: solve.date }),
          cubeId,
          event: plan.event,
          sessionId,
          scramble: moves === null ? null : { moves, source: 'generated' },
          timeMs: solve.timeMs,
          penalty: solve.penalty,
          source: 'manual',
          moves: null,
          createdAt: solve.date,
          updatedAt,
          deletedAt: null,
        });
      });
    }

    const imported = await this.solves.addImported(solves);

    return { imported, duplicates: solves.length - imported, unreadable };
  }

  // A new cube takes the solves in the default session of the event.
  private async newSession(plan: ImportPlan, cubeId: string, fresh: boolean): Promise<string> {
    if (fresh) {
      return this.cubes.sessionsOf(cubeId, plan.event)[0].id;
    }

    return (await this.cubes.addSession(cubeId, plan.event, plan.session.name, 'blue')).id;
  }
}
