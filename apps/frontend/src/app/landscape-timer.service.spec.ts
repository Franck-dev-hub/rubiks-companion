import { BreakpointObserver } from '@angular/cdk/layout';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { FocusModeService } from './core/focus-mode.service';
import { TimerSettingsService } from './core/timer-settings.service';
import { LandscapeTimer } from './landscape-timer.service';

@Component({ template: '' })
class Page {}

describe('LandscapeTimer', () => {
  const landscape = new BehaviorSubject({ matches: false });

  async function open(url: string): Promise<Router> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: Page }]),
        { provide: BreakpointObserver, useValue: { observe: () => landscape } },
      ],
    });
    TestBed.inject(LandscapeTimer);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    await settle();

    return router;
  }

  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function hold(sideways: boolean): Promise<void> {
    landscape.next({ matches: sideways });
    await settle();
  }

  beforeEach(() => {
    localStorage.clear();
    landscape.next({ matches: false });
  });

  it('goes to the timer from a tab, and back once upright', async () => {
    const router = await open('/fr/cubes');

    await hold(true);
    expect(router.url).toBe('/fr/timer');

    await hold(false);
    expect(router.url).toBe('/fr/cubes');
  });

  it('stays on the timer when it was already there', async () => {
    const router = await open('/fr/timer');

    await hold(true);
    await hold(false);

    expect(router.url).toBe('/fr/timer');
  });

  it('leaves a page that is not a tab alone', async () => {
    const router = await open('/fr/settings');

    await hold(true);

    expect(router.url).toBe('/fr/settings');
  });

  it('never leaves the timer during a solve', async () => {
    const router = await open('/fr/stats');
    await hold(true);
    TestBed.inject(FocusModeService).busy.set(true);

    await hold(false);

    expect(router.url).toBe('/fr/timer');
  });

  it('leaves every tab alone once the setting is off', async () => {
    localStorage.setItem('rubiks-companion.landscape-timer', 'off');
    const router = await open('/fr/stats');

    await hold(true);

    expect(router.url).toBe('/fr/stats');
  });

  it('stays on the timer when the setting is turned off there', async () => {
    const router = await open('/fr/cubes');
    await hold(true);

    TestBed.inject(TimerSettingsService).landscapeTimer.set(false);
    await settle();
    await hold(false);

    expect(router.url).toBe('/fr/timer');
  });
});
