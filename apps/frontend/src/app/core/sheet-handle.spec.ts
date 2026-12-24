import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { stubDialog } from '../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../testing/transloco-testing';
import { SheetHandle } from './sheet-handle';

@Component({
  imports: [SheetHandle],
  template: `<dialog><app-sheet-handle /></dialog>`,
})
class Sheet {}

describe('SheetHandle', () => {
  let fixture: ComponentFixture<Sheet>;
  let sheet: HTMLDialogElement;
  let handle: HTMLButtonElement;

  const pull = (to: number): void => {
    handle.dispatchEvent(new PointerEvent('pointerdown', { clientY: 0 }));
    handle.dispatchEvent(new PointerEvent('pointermove', { clientY: to }));
    handle.dispatchEvent(new PointerEvent('pointerup', { clientY: to }));
    handle.click();
  };

  beforeAll(stubDialog);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Sheet, ...translocoTesting()],
      providers: [...translocoTestingProviders],
    });
    fixture = TestBed.createComponent(Sheet);
    fixture.detectChanges();
    sheet = (fixture.nativeElement as HTMLElement).querySelector('dialog') as HTMLDialogElement;
    handle = sheet.querySelector('.sheet-handle') as HTMLButtonElement;
    handle.setPointerCapture = () => undefined;
    sheet.showModal();
  });

  it('springs back from a short pull', () => {
    pull(40);

    expect(sheet.hasAttribute('open')).toBe(true);
    expect(sheet.style.translate).toBe('');
  });

  it('closes on a long pull', () => {
    pull(150);

    expect(sheet.hasAttribute('open')).toBe(false);
  });

  it('closes on a tap', () => {
    handle.click();

    expect(sheet.hasAttribute('open')).toBe(false);
  });
});
