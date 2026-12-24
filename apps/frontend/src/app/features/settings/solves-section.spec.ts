import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { SolvesSection } from './solves-section';

describe('SolvesSection', () => {
  it('links to the csTimer import', () => {
    TestBed.configureTestingModule({
      imports: [SolvesSection, ...translocoTesting()],
      providers: [provideRouter([]), ...translocoTestingProviders],
    });
    const fixture = TestBed.createComponent(SolvesSection);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('a');

    expect(link?.textContent).toContain('Import from csTimer');
    expect(link?.getAttribute('href')).toBe('/en-GB/settings/import');
  });
});
