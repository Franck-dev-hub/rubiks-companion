import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { CUBE_DRIVER, CubeDriver, CubeEvent } from './cube-driver';
import { CubeStage } from './cube-stage';
import { TimerSettingsService } from '../../core/timer-settings.service';
import { SmartCubeService } from './smart-cube.service';

describe('CubeStage', () => {
  let fixture: ComponentFixture<CubeStage>;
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
      imports: [CubeStage, ...translocoTesting()],
      providers: [...translocoTestingProviders, { provide: CUBE_DRIVER, useValue: driver }],
    });
    fixture = TestBed.createComponent(CubeStage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('shows the cube flat or in 3D, as set in the settings', () => {
    expect(element.querySelectorAll('.cube-net__sticker')).toHaveLength(54);

    TestBed.inject(TimerSettingsService).cubeView.set('3d');
    fixture.detectChanges();

    expect(element.querySelectorAll('.cube-model__sticker')).toHaveLength(54);
    expect(element.querySelector('.cube-stage__tools')).toBeNull();
  });

  it('offers to recentre or switch off the gyroscope of a cube that has one', async () => {
    TestBed.inject(TimerSettingsService).cubeView.set('3d');
    await TestBed.inject(SmartCubeService).connect();
    events.next({ type: 'gyro', rotation: { x: 0, y: 0, z: 0, w: 1 } });
    fixture.detectChanges();

    expect(element.querySelector('.cube-stage__tools')?.textContent).toContain('Recentre');
    click('Gyroscope');
    expect(element.querySelector('.cube-stage__tools')?.textContent).not.toContain('Recentre');
    expect(element.querySelector('.cube-stage__model--by-hand')).not.toBeNull();
  });
});
