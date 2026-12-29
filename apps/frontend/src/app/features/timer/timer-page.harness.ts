import 'fake-indexeddb/auto';
import { Type } from '@angular/core';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, map } from 'rxjs';
import { expect, vi } from 'vitest';
import { PHONE_LANDSCAPE } from '../../core/focus-mode.service';
import { LOCAL_STORE, openLocalStore } from '../../core/local-store';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { CubesService } from '../../shared/cubes/cubes.service';
import { SolvesService } from '../../shared/solves/solves.service';
import { SCRAMBLE_GENERATOR } from './scramble.service';
import { TimerPage } from './timer-page';

// The whole timer page, mounted as a user meets it: each block's spec drives it through here.
export class TimerPageHarness {
  fixture!: ComponentFixture<TimerPage>;
  element!: HTMLElement;
  // A phone unless a test says otherwise: jsdom's window is desktop wide.
  readonly wide = new BehaviorSubject(false);
  readonly landscape = new BehaviorSubject(false);

  async create(
    generator: (event: string) => Promise<string> = async () => "R U R' U'",
    waitForScramble = true,
  ): Promise<void> {
    this.wide.next(false);
    this.landscape.next(false);
    TestBed.configureTestingModule({
      imports: [TimerPage, ...translocoTesting()],
      providers: [
        provideRouter([]),
        ...translocoTestingProviders,
        {
          provide: LOCAL_STORE,
          useValue: openLocalStore(`timer-${crypto.getRandomValues(new Uint32Array(1))[0]}`),
        },
        { provide: SCRAMBLE_GENERATOR, useValue: generator },
        {
          provide: BreakpointObserver,
          useValue: {
            observe: (query: string) =>
              (query === PHONE_LANDSCAPE ? this.landscape : this.wide).pipe(
                map((matches): BreakpointState => ({ matches, breakpoints: {} })),
              ),
          },
        },
      ],
    });
    this.fixture = TestBed.createComponent(TimerPage);
    this.element = this.fixture.nativeElement as HTMLElement;
    await this.fixture.whenStable();
    const cubes = TestBed.inject(CubesService);
    // Saved after its session: a key pressed before it does nothing.
    await vi.waitFor(() => expect(cubes.cube()).not.toBeNull());
    // The scramble comes once the session is read from IndexedDB, or fails.
    await vi.waitFor(() => {
      if (!waitForScramble) {
        return;
      }
      this.fixture.detectChanges();
      expect(this.element.querySelector('.scramble-bar__scramble')?.textContent).not.toContain(
        'Generating',
      );
    });
  }

  // The page's own services are scoped to it: TestBed.inject does not reach them.
  service<T>(token: Type<T>): T {
    return this.fixture.debugElement.injector.get(token);
  }

  // IndexedDB answers outside Angular's view: poll until the page shows the expected text.
  async expectText(selector: string, text: string): Promise<void> {
    await vi.waitFor(() => {
      this.fixture.detectChanges();
      expect(this.element.querySelector(selector)?.textContent?.trim()).toBe(text);
    });
  }

  // Each solve waits for the next scramble, as the timer does.
  async solveTimes(...times: number[]): Promise<void> {
    const solves = TestBed.inject(SolvesService);
    let at = 1_000;
    for (const [index, time] of times.entries()) {
      await this.expectText('.scramble-bar__scramble', "R U R' U'");
      key('keydown', at);
      key('keyup', at + 500);
      key('keydown', at + 500 + time, 'KeyA');
      key('keyup', at + 600 + time, 'KeyA');
      await vi.waitFor(() => expect(solves.solves()).toHaveLength(index + 1));
      at += time + 10_000;
    }
    this.fixture.detectChanges();
  }
}

export function key(type: 'keydown' | 'keyup', timeStamp: number, code = 'Space'): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    code,
    key: code === 'Space' ? ' ' : code,
    cancelable: true,
  });
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  document.dispatchEvent(event);

  return event;
}

export function generatorReturning(scramble: Promise<string>) {
  return async () => scramble;
}
