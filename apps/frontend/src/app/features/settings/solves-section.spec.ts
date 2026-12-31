import 'fake-indexeddb/auto';
import { TestBed } from '@angular/core/testing';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { BackupService } from './backup/backup.service';
import { SolvesSection } from './solves-section';

describe('SolvesSection', () => {
  const { showModal } = HTMLDialogElement.prototype;

  // The language is kept there: another test may have left its own.
  beforeEach(() => {
    localStorage.clear();
    // jsdom has no showModal.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
  });
  afterEach(() => {
    HTMLDialogElement.prototype.showModal = showModal;
  });

  const save = vi.fn().mockResolvedValue(undefined);

  function render() {
    TestBed.configureTestingModule({
      imports: [SolvesSection, ...translocoTesting()],
      providers: [{ provide: BackupService, useValue: { save } }, ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(SolvesSection);
    fixture.detectChanges();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  const press = (element: HTMLElement, name: string) =>
    [...element.querySelectorAll('button')]
      .find((each) => each.textContent?.trim() === name)
      ?.click();

  it('opens the import of times in a window', () => {
    const { fixture, element } = render();
    expect(element.querySelector('app-times-import')).toBeNull();

    press(element, 'Import');
    fixture.detectChanges();

    expect(element.querySelector('dialog app-times-import input[type="file"]')).not.toBeNull();
  });

  it('confirms the download of the times', async () => {
    const { fixture, element } = render();
    press(element, 'Export');
    await fixture.whenStable();

    expect(save).toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts()).toEqual([
      expect.objectContaining({ message: 'Times exported', tone: 'success' }),
    ]);
  });
});
