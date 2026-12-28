import { TestBed } from '@angular/core/testing';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { PlayerSpeed } from './player-speed';

describe('PlayerSpeed', () => {
  it('unfolds the speeds, then folds on the one chosen', () => {
    TestBed.configureTestingModule({
      imports: [PlayerSpeed, ...translocoTesting()],
      providers: [...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(PlayerSpeed);
    fixture.componentRef.setInput('speed', 1);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const fold = element.querySelector('details')!;
    const options = [...element.querySelectorAll('button')];
    expect(options.map((each) => each.textContent?.trim())).toEqual(['x0.5', 'x1', 'x2']);

    fold.open = true;
    options[2].click();
    fixture.detectChanges();
    expect(fold.open).toBe(false);
    expect(element.querySelector('summary')?.textContent?.trim()).toBe('x2');
    expect(fixture.componentInstance.speed()).toBe(2);
  });
});
