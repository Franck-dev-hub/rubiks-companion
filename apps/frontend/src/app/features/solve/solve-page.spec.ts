import 'fake-indexeddb/auto';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { CUBE_DRIVER, CubeDriver, CubeEvent } from '../../shared/cube/cube-driver';
import { CUBE_SOLVER, CubeSolver } from '../../shared/cube/cube-pattern';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { SmartCubeService } from '../../shared/cube/smart-cube.service';
import { SolvePage } from './solve-page';

describe('SolvePage', () => {
  let fixture: ComponentFixture<SolvePage>;
  let element: HTMLElement;
  let events: Subject<CubeEvent>;
  let solver: ReturnType<typeof vi.fn<CubeSolver>>;

  const moves = () =>
    [...element.querySelectorAll('.solve-page__move')].map((move) => move.textContent?.trim());

  beforeEach(() => {
    localStorage.clear();
    events = new Subject<CubeEvent>();
    solver = vi.fn<CubeSolver>(async () => ["R'", 'U']);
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
      imports: [SolvePage, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        provideRouter([]),
        { provide: CUBE_SOLVER, useValue: solver },
        { provide: CUBE_DRIVER, useValue: driver },
      ],
    });
    fixture = TestBed.createComponent(SolvePage);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('offers to connect a cube when there is none', () => {
    expect(element.querySelector('.solve-page__working')?.textContent?.trim()).toBe(
      'Connect your cube to follow the solution, move by move.',
    );
    expect(element.querySelector('.solve-page__connect')?.textContent?.trim()).toBe(
      'Connect a cube',
    );
  });

  it('follows the solution move by move, and stays on a turn', async () => {
    const cube = TestBed.inject(SmartCubeService);
    await cube.connect();
    events.next({ type: 'state', facelets: turn(turn(SOLVED_FACELETS, "U'"), 'R') });
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(moves()).toEqual(["R'", 'U']);
    });

    events.next({ type: 'move', move: "R'", hostMs: 0, cubeMs: null });
    fixture.detectChanges();
    expect(moves()).toEqual(['U']);
    expect(element.querySelector('.solve-page__move--next')?.textContent?.trim()).toBe('U');

    events.next({ type: 'move', move: 'U', hostMs: 0, cubeMs: null });
    fixture.detectChanges();
    expect(element.querySelector('.solve-page__solved')?.textContent?.trim()).toBe('Solved');
  });

  it('tells a failed solve, and works the moves out again on retry', async () => {
    const text = (selector: string) => element.querySelector(selector)?.textContent?.trim();
    solver.mockRejectedValueOnce(new Error('no worker'));
    let way: (path: string[]) => void = () => undefined;
    solver.mockImplementationOnce(() => new Promise((resolve) => (way = resolve)));
    await TestBed.inject(SmartCubeService).connect();
    events.next({ type: 'state', facelets: turn(turn(SOLVED_FACELETS, "U'"), 'R') });
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text('.solve-page__retry')).toBe('Retry');
    });
    expect(text('.solve-page__moves .solve-page__working')).toBe(
      'Working out the moves failed. Try again, or reload the page if it keeps failing.',
    );
    expect(text('.solve-page__title')).toBe('Solve');
    expect(element.querySelector('.solve-page__back')).not.toBeNull();
    expect(element.querySelector('app-cube-stage')).not.toBeNull();

    element.querySelector<HTMLButtonElement>('.solve-page__retry')?.click();
    fixture.detectChanges();
    expect(text('.solve-page__moves .solve-page__working')).toBe('Working out the moves…');
    expect(element.querySelector('.solve-page__retry')).toBeNull();

    way(['U']);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(moves()).toEqual(['U']);
    });
  });
});
