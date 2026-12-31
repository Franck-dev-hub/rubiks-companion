import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Button } from '../../../shared/ui/button/button';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { BackupService } from './backup.service';

// Two rows of the solves section: take the data out, and bring it back.
@Component({
  selector: 'app-backup-rows',
  imports: [Button, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './backup-rows.html',
  styleUrl: './backup-rows.scss',
})
export class BackupRows {
  private readonly backup = inject(BackupService);
  private readonly toasts = inject(ToastService);
  private readonly transloco = inject(TranslocoService);

  protected readonly busy = signal(false);
  protected readonly failure = signal<'invalid' | 'failed' | null>(null);

  // The browser does not tell when the file is written: the message comes once the download starts.
  protected async download(): Promise<void> {
    await this.backup.save();
    this.toasts.show(this.transloco.translate('localData.saved'), { tone: 'success' });
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file === undefined) {
      return;
    }
    this.busy.set(true);
    this.failure.set(null);
    try {
      const count = await this.backup.restore(await file.text());
      if (count === null) {
        this.failure.set('invalid');
      } else {
        this.toasts.show(this.transloco.translate('backup.restored', { count }), {
          tone: 'success',
        });
      }
    } catch {
      this.failure.set('failed');
    } finally {
      // The same file can be chosen again.
      input.value = '';
      this.busy.set(false);
    }
  }
}
