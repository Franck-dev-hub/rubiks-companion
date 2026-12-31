import { TestBed } from '@angular/core/testing';
import { translocoTesting, translocoTestingProviders } from '../../../../testing/transloco-testing';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { BackupRows } from './backup-rows';
import { BackupService } from './backup.service';

describe('BackupRows', () => {
  it('confirms the download', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [BackupRows, ...translocoTesting()],
      providers: [{ provide: BackupService, useValue: { save } }, ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(BackupRows);
    fixture.detectChanges();
    const download = (fixture.nativeElement as HTMLElement).querySelector('button');
    download?.click();
    await fixture.whenStable();

    expect(save).toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts()).toEqual([
      expect.objectContaining({
        message: 'Backup downloaded',
        tone: 'success',
      }),
    ]);
  });
});
