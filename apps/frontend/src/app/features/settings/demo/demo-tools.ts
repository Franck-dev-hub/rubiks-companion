import { Injector, inject } from '@angular/core';
import { EnvironmentTool } from '../../../core/environment/environment-tools';
import { ToastService } from '../../../shared/ui/toast/toast.service';
// Types only: prod loads this file, and must load none of the data.
import type { DemoProfile } from './demo-data';
import type { DemoDataService } from './demo-data.service';

const LABELS: Record<DemoProfile, string> = {
  occasional: 'occasional',
  casual: 'casual',
  regular: 'regular',
  pro: 'pro',
  expert: '0 to hero',
};

/** The buttons of the environment toolbar that fill the browser with the history of one kind of cuber. */
export function demoTools(): readonly EnvironmentTool[] {
  const injector = inject(Injector);
  const toasts = inject(ToastService);
  let last = Promise.resolve();
  const tool = (
    label: string,
    done: string,
    work: (demo: DemoDataService) => Promise<void>,
  ): EnvironmentTool => ({
    label,
    environments: ['dev', 'preprod'],
    run: () => {
      // One after the other: two profiles loaded at once would mix.
      last = last
        .catch(() => undefined)
        .then(async () => {
          const { DemoDataService } = await import('./demo-data.service');
          await work(injector.get(DemoDataService));
          toasts.show(done, { tone: 'success' });
        });

      return last;
    },
  });

  return [
    ...(Object.entries(LABELS) as [DemoProfile, string][]).map(([profile, label]) =>
      tool(`Demo data: ${label}`, `Demo data loaded: ${label}`, (demo) =>
        demo.load(profile, `Demo ${label}`),
      ),
    ),
    tool('Remove the demo data', 'Demo data removed', (demo) => demo.remove()),
  ];
}
