import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { stubDialog } from '../../../testing/dialog';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { TimerOptions } from './timer-options';
import { TimerSettingsService } from '../../core/timer-settings.service';

describe('TimerOptions', () => {
  let fixture: ComponentFixture<TimerOptions>;
  let element: HTMLElement;

  beforeAll(stubDialog);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TimerOptions, ...translocoTesting()],
      providers: [...translocoTestingProviders, provideRouter([])],
    });
    fixture = TestBed.createComponent(TimerOptions);
    element = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    fixture.componentInstance.open();
    fixture.detectChanges();
  });

  it('offers the countdown only once inspection is on, and turns it off', () => {
    const switches = () => element.querySelectorAll<HTMLButtonElement>('[role="switch"]');
    expect(switches()).toHaveLength(1);

    switches()[0].click();
    fixture.detectChanges();
    switches()[1].click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).countdown()).toBe(false);
    expect(localStorage.getItem('rubiks-companion.inspection-countdown')).toBe('off');
  });

  it('switches to typed scrambles', () => {
    [...element.querySelectorAll('button')]
      .find((each) => each.textContent?.trim() === 'Manual')
      ?.click();
    TestBed.tick();

    expect(TestBed.inject(TimerSettingsService).scrambles()).toBe('typed');
  });

  it('leads to the app settings', () => {
    expect(element.querySelector('.timer-options__app')?.getAttribute('href')).toBe(
      '/en-GB/settings',
    );
  });
});
