import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import {
  stubDialog,
  translocoTesting,
  translocoTestingProviders,
} from '../../../testing/transloco-testing';
import { CUBE_DRIVER, CubeDriver, CubeEvent } from './cube-driver';
import { CUBE_SOLVER } from './cube-pattern';
import { CubeView } from './cube-view';
import { SOLVED_FACELETS, turn } from './facelets';
import { TimerSettingsService } from '../timer/timer-settings.service';
import { SmartCubeService } from './smart-cube.service';

describe('CubeView', () => {
  let fixture: ComponentFixture<CubeView>;
  let element: HTMLElement;
  let events: Subject<CubeEvent>;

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

  beforeAll(stubDialog);

  beforeEach(() => {
    localStorage.clear();
    events = new Subject<CubeEvent>();
    const driver: CubeDriver = {
      supported: true,
      connect: async () => ({
        name: 'GAN-1A2B',
        details: {},
        events,
        requestState: async () => undefined,
        markSolved: async () => undefined,
        disconnect: async () => undefined,
      }),
    };
    TestBed.configureTestingModule({
      imports: [CubeView, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        { provide: CUBE_SOLVER, useValue: async () => ["R'"] },
        { provide: CUBE_DRIVER, useValue: driver },
      ],
    });
    fixture = TestBed.createComponent(CubeView);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.open();
    fixture.detectChanges();
  });

  it('shows the cube flat or in 3D, as set in the settings', () => {
    expect(element.querySelectorAll('.cube-net__sticker')).toHaveLength(54);

    TestBed.inject(TimerSettingsService).cubeView.set('3d');
    fixture.detectChanges();

    expect(element.querySelectorAll('.cube-model__sticker')).toHaveLength(54);
    expect(element.querySelector('.cube-view__tools')).toBeNull();
  });

  it('offers to recentre or switch off the gyroscope of a cube that has one', async () => {
    TestBed.inject(TimerSettingsService).cubeView.set('3d');
    await TestBed.inject(SmartCubeService).connect();
    events.next({ type: 'gyro', rotation: { x: 0, y: 0, z: 0, w: 1 } });
    fixture.detectChanges();

    expect(element.querySelector('.cube-view__tools')?.textContent).toContain('Recentre');
    click('Gyroscope');
    expect(element.querySelector('.cube-view__tools')?.textContent).not.toContain('Recentre');
    expect(element.querySelector('.cube-view__model--by-hand')).not.toBeNull();
  });

  it('shows the shortest solution until the cube moves', async () => {
    const cube = TestBed.inject(SmartCubeService);
    cube.facelets.set(turn(SOLVED_FACELETS, 'R'));

    click('Solve');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(element.querySelector('.cube-view__moves')?.textContent?.trim()).toBe("R'");
    });

    cube.facelets.set(SOLVED_FACELETS);
    fixture.detectChanges();
    expect(element.querySelector('.cube-view__solution')).toBeNull();
  });
});
