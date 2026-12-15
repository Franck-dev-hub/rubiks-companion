import { TestBed } from '@angular/core/testing';
import { ScramblePreview } from './scramble-preview';

describe('ScramblePreview', () => {
  it('outlines each square-1 piece once, and drops the slice line that runs past it', async () => {
    const fixture = TestBed.createComponent(ScramblePreview);
    fixture.componentRef.setInput('puzzle', 'sq1');
    fixture.componentRef.setInput('scramble', '');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    await vi.waitFor(() => expect(element.querySelector('svg')).not.toBeNull(), 10_000);

    // Per layer, four edges show two sides each and eight half corners one each.
    expect(element.querySelectorAll('.scramble-preview__gap').length).toBe(2 * (4 * 2 + 8));
    expect(element.querySelector('#DIAGONALS')).toBeNull();
  });
});
