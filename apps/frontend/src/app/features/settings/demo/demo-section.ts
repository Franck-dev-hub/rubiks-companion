import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { SolvesService } from '../../../shared/solves/solves.service';
import { SettingsSection } from '../../../shared/ui/settings-section/settings-section';
import { DEMO_PROFILES, DemoProfile } from './demo-data';
import { DemoDataService } from './demo-data.service';

// Never in prod: fills the browser with the history of one kind of cuber.
@Component({
  selector: 'app-demo-section',
  imports: [SettingsSection, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './demo-section.html',
  styleUrl: './demo-section.scss',
})
export class DemoSection {
  private readonly transloco = inject(TranslocoService);
  protected readonly demo = inject(DemoDataService);
  protected readonly profiles = DEMO_PROFILES;
  protected readonly busy = signal(false);

  constructor() {
    void inject(SolvesService).load();
  }

  protected async load(profile: DemoProfile): Promise<void> {
    const name = this.transloco.translate('demo.cube', {
      profile: this.transloco.translate(`demo.${profile}`),
    });
    await this.run(() => this.demo.load(profile, name));
  }

  protected async remove(): Promise<void> {
    await this.run(() => this.demo.remove());
  }

  private async run(work: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await work();
    } finally {
      this.busy.set(false);
    }
  }
}
