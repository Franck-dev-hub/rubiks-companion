import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { AddressPrompt, CUBE_DRIVER, CubeDriver, CubeEvent } from './cube-driver';
import { CubeSheet } from './cube-sheet';
import { SOLVED_FACELETS } from './facelets';
import { BluetoothOffError } from './native-bluetooth';
import { TimerSettingsService } from '../../core/timer-settings.service';
import { SmartCubeService } from './smart-cube.service';

describe('CubeSheet', () => {
  let fixture: ComponentFixture<CubeSheet>;
  let element: HTMLElement;
  let events: Subject<CubeEvent>;
  let driver: CubeDriver & { address: Promise<string | null> | null };

  function open(supported = true): void {
    events = new Subject<CubeEvent>();
    driver = {
      supported,
      address: null,
      async connect(askAddress: AddressPrompt) {
        driver.address = askAddress('GAN-1A2B');
        if ((await driver.address) === null) {
          throw new Error('No address');
        }

        return {
          name: 'GAN-1A2B',
          details: { protocol: 'GAN Gen2' },
          events,
          requestState: async () => undefined,
          markSolved: async () => undefined,
          disconnect: async () => undefined,
        };
      },
    };
    TestBed.configureTestingModule({
      imports: [CubeSheet, ...translocoTesting()],
      providers: [...translocoTestingProviders, { provide: CUBE_DRIVER, useValue: driver }],
    });
    fixture = TestBed.createComponent(CubeSheet);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.open();
    fixture.detectChanges();
  }

  function click(label: string): void {
    const button = [...element.querySelectorAll('button')].find(
      (each) => each.textContent?.trim() === label,
    );
    if (button === undefined) {
      throw new Error(`No button "${label}"`);
    }
    button.click();
    fixture.detectChanges();
  }

  function typeAddress(text: string): void {
    const input = element.querySelector('.cube-sheet__input') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    (element.querySelector('.cube-sheet__address') as HTMLFormElement).dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    fixture.detectChanges();
  }

  beforeAll(stubDialog);

  it('asks the address, refuses a wrong one, and shows what the cube says once connected', async () => {
    open();

    click('Connect a cube');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__label')?.textContent?.trim()).toBe(
        'Address of GAN-1A2B',
      );
    });
    typeAddress('AB:CD:EF');
    expect(element.querySelector('.cube-sheet__error')?.textContent?.trim()).toContain('Six pairs');

    typeAddress('abcdef012345');
    expect(await driver.address).toBe('AB:CD:EF:01:23:45');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__name')?.textContent?.trim()).toBe('GAN-1A2B');
    });
    events.next({ type: 'battery', percent: 64 });
    fixture.detectChanges();

    expect(element.querySelector('.cube-sheet__detail')?.textContent).toContain('GAN Gen2');
    expect(element.querySelector('.cube-sheet__battery')?.textContent?.trim()).toBe('Battery 64%');
    expect(TestBed.inject(SmartCubeService).facelets()).toBe(SOLVED_FACELETS);
  });

  it('sets how a connected cube is shown, and whether it starts and stops the timer', async () => {
    open();
    const cube = TestBed.inject(SmartCubeService);
    const settings = TestBed.inject(TimerSettingsService);

    click('Connect a cube');
    await vi.waitFor(() => expect(cube.addressFor()).not.toBeNull());
    cube.giveAddress('AB:CD:EF:01:23:45');
    await vi.waitFor(() => expect(cube.status()).toBe('connected'));
    fixture.detectChanges();
    (element.querySelector('[role="switch"]') as HTMLButtonElement).click();
    click('3D');

    expect(settings.cubeTimer()).toBe(true);
    expect(settings.cubeView()).toBe('3d');
  });

  it('leaves the cube off the timer at first, even after the old stop option, then keeps the choice (CA15)', () => {
    localStorage.clear();
    localStorage.setItem('rubiks-companion.stop-on-solved', 'on');
    const first = TestBed.inject(TimerSettingsService);
    expect(first.cubeTimer()).toBe(false);

    first.cubeTimer.set(true);
    TestBed.tick();
    TestBed.resetTestingModule();

    expect(TestBed.inject(TimerSettingsService).cubeTimer()).toBe(true);
  });

  it('gives up when the address is cancelled', async () => {
    open();

    click('Connect a cube');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__address')).not.toBeNull();
    });
    click('Cancel');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__text')?.textContent).toContain('failed');
    });
  });

  it('offers to connect again once the link is lost', async () => {
    open();
    const cube = TestBed.inject(SmartCubeService);

    click('Connect a cube');
    await vi.waitFor(() => expect(cube.addressFor()).not.toBeNull());
    cube.giveAddress('AB:CD:EF:01:23:45');
    await vi.waitFor(() => expect(cube.status()).toBe('connected'));
    events.next({ type: 'disconnected' });
    fixture.detectChanges();

    expect(element.querySelector('.cube-sheet__primary')?.textContent?.trim()).toBe(
      'Connect again',
    );
  });

  it('lists the cubes in range, and connects to the chosen one without asking its address', async () => {
    open();
    const cube = TestBed.inject(SmartCubeService);
    const link = driver.connect.bind(driver);
    driver.connect = async (_askAddress, chooseCube) => {
      const cubes = of([
        { id: 'one', name: 'GAN-1A2B' },
        { id: 'two', name: 'GAN-9Z8Y' },
      ]);
      if ((await chooseCube(cubes)) !== 'two') {
        throw new Error('Wrong cube');
      }

      // The address the system gave: the panel never asks it.
      return link(async () => 'AB:CD:EF:01:23:45', chooseCube);
    };

    click('Connect a cube');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelectorAll('.cube-sheet__choice')).toHaveLength(2);
    });
    click('GAN-9Z8Y');
    expect(element.querySelector('.cube-sheet__text')?.textContent?.trim()).toBe(
      'Connecting to GAN-9Z8Y…',
    );
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__name')?.textContent?.trim()).toBe('GAN-1A2B');
    });

    expect(cube.addressFor()).toBeNull();
    expect(element.querySelector('.cube-sheet__address')).toBeNull();
  });

  it('closes the list on Cancel, with no failure', async () => {
    open();
    driver.connect = async (_askAddress, chooseCube) => {
      await chooseCube(of([]));
      throw new DOMException('User cancelled', 'NotFoundError');
    };

    click('Connect a cube');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__text')?.textContent).toContain('in range');
    });
    click('Cancel');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__primary')?.textContent?.trim()).toBe(
        'Connect a cube',
      );
    });

    expect(element.querySelector('.cube-sheet__text')).toBeNull();
  });

  it('says to turn Bluetooth on when it is off', async () => {
    open();
    driver.connect = async () => {
      throw new BluetoothOffError('Bluetooth is off');
    };

    click('Connect a cube');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-sheet__text')?.textContent?.trim()).toBe(
        'Bluetooth is off or missing. Turn it on, then try again.',
      );
    });
  });

  it('asks to install the desktop app on Linux', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (X11; Linux x86_64) Chrome/143.0',
    );
    open(false);

    expect(element.querySelector('.cube-sheet__logo')?.getAttribute('aria-label')).toBe('Linux');
    expect(element.querySelector('.cube-sheet__text')?.textContent?.trim()).toBe(
      'Not supported in the browser: install the desktop app.',
    );
    expect(element.querySelector('.cube-sheet__primary')).toBeNull();
    vi.restoreAllMocks();
  });

  it('shows the Android logo on a phone without Bluetooth', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Linux; Android 15; Pixel 9) Firefox/140.0',
    );
    open(false);

    expect(element.querySelector('.cube-sheet__logo')?.getAttribute('aria-label')).toBe('Android');
    expect(element.querySelector('.cube-sheet__text')?.textContent?.trim()).toBe(
      'Needs Chrome or Edge.',
    );
    vi.restoreAllMocks();
  });

  it('asks for Chrome or Edge elsewhere', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/140.0',
    );
    open(false);

    expect(element.querySelector('.cube-sheet__logo')?.getAttribute('aria-label')).toBe('Windows');
    expect(element.querySelector('.cube-sheet__text')?.textContent?.trim()).toBe(
      'Needs Chrome or Edge.',
    );
    expect(element.querySelector('.cube-sheet__primary')).toBeNull();
    vi.restoreAllMocks();
  });
});
