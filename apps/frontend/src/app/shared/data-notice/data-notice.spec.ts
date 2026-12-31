import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { FocusModeService } from '../../core/focus-mode.service';
import { AppVersionService } from '../../core/version/app-version.service';
import { ToastService } from '../ui/toast/toast.service';
import { isBeforeV1 } from './before-v1';
import { DATA_NOTICE_KEY, DataNotice } from './data-notice';

describe('isBeforeV1', () => {
  it('warns before 1.0.0 and in dev', () => {
    expect(isBeforeV1('v0.2.0', 'prod')).toBe(true);
    expect(isBeforeV1('v0.2.0-rc.9', 'preprod')).toBe(true);
    expect(isBeforeV1('0.2.0', 'prod')).toBe(true);
    expect(isBeforeV1('dev', 'dev')).toBe(true);
  });

  it('stays quiet from 1.0.0, a release candidate included', () => {
    expect(isBeforeV1('v1.0.0', 'prod')).toBe(false);
    expect(isBeforeV1('1.0.0', 'prod')).toBe(false);
    expect(isBeforeV1('1.0.0-rc.1', 'preprod')).toBe(false);
  });

  it('stays quiet in prod while the version is not read yet', () => {
    expect(isBeforeV1('dev', 'prod')).toBe(false);
  });
});

describe('DataNotice', () => {
  const busy = signal(false);
  const focused = signal(false);

  function open(version = '0.2.0') {
    TestBed.configureTestingModule({
      imports: [DataNotice, ...translocoTesting()],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: AppVersionService,
          useValue: { version: signal(version), environment: signal('prod') },
        },
        {
          provide: FocusModeService,
          useValue: { busy, on: focused },
        },
        ...translocoTestingProviders,
      ],
    });
    const fixture = TestBed.createComponent(DataNotice);
    fixture.detectChanges();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  const card = (element: HTMLElement) => element.querySelector('.data-notice');

  beforeEach(() => {
    localStorage.clear();
    busy.set(false);
    focused.set(false);
  });

  it('warns and links to the solves section of the settings', () => {
    const { element } = open();
    const link = element.querySelector('a');

    expect(card(element)?.textContent).toContain('an update may erase your times');
    expect(link?.getAttribute('href')).toBe('/en-GB/settings#solves');
  });

  it('does not come back once closed', () => {
    const { fixture, element } = open();
    (element.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(card(element)).toBeNull();
    expect(localStorage.getItem(DATA_NOTICE_KEY)).not.toBeNull();

    TestBed.resetTestingModule();
    expect(card(open().element)).toBeNull();
  });

  it('counts the link as read', async () => {
    const { fixture, element } = open();
    (element.querySelector('a') as HTMLAnchorElement).click();
    await fixture.whenStable();

    expect(localStorage.getItem(DATA_NOTICE_KEY)).not.toBeNull();
  });

  it('comes back at the next visit when ignored', () => {
    open();
    TestBed.resetTestingModule();

    expect(card(open().element)).not.toBeNull();
  });

  it('hides during a solve, then comes back', () => {
    const { fixture, element } = open();
    busy.set(true);
    fixture.detectChanges();

    expect(card(element)).toBeNull();

    busy.set(false);
    fixture.detectChanges();
    expect(card(element)).not.toBeNull();
  });

  it('makes way for a toast, then comes back', () => {
    const { fixture, element } = open();
    const toasts = TestBed.inject(ToastService);
    const id = toasts.show('Backup downloaded.');
    fixture.detectChanges();

    expect(card(element)).toBeNull();

    toasts.dismiss(id);
    fixture.detectChanges();
    expect(card(element)).not.toBeNull();
  });

  it('hides in focus mode', () => {
    focused.set(true);

    expect(card(open().element)).toBeNull();
  });

  it('shows nothing from 1.0.0', () => {
    expect(card(open('1.0.0').element)).toBeNull();
  });
});
