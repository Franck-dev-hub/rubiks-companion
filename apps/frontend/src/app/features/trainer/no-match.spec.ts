import { TestBed } from '@angular/core/testing';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { NoMatch } from './no-match';

describe('NoMatch', () => {
  it('says why the filter is empty and leads back to every case', () => {
    TestBed.configureTestingModule({
      imports: [NoMatch, ...translocoTesting()],
      providers: translocoTestingProviders,
    });
    const fixture = TestBed.createComponent(NoMatch);
    fixture.componentRef.setInput('filter', 'due');
    fixture.componentRef.setInput('label', 'See every case');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Nothing to review for now.');

    element.querySelector('button')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.filter()).toBe('all');
    expect(element.querySelector('button')).toBeNull();
  });
});
