import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { translocoTesting, translocoTestingProviders } from '../../../testing/transloco-testing';
import { Solve } from './solve';
import { SolveResult } from './solve-result';
import { SolvesService } from './solves.service';

const SOLVE = { id: 'a', timeMs: 10_000, penalty: '+2' } as Solve;

describe('SolveResult', () => {
  function render(records: string[], still = false): HTMLElement {
    TestBed.configureTestingModule({
      imports: [SolveResult, ...translocoTesting()],
      providers: [
        ...translocoTestingProviders,
        { provide: SolvesService, useValue: { records: signal(new Map([['a', records]])) } },
      ],
    });
    const fixture = TestBed.createComponent(SolveResult);
    fixture.componentRef.setInput('solve', SOLVE);
    fixture.componentRef.setInput('still', still);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('says every record of the solve behind its time', () => {
    const element = render(['pb', 'ao5']);
    const button = element.querySelector('button')!;
    const tip = element.querySelector('[popover]')!;

    expect(element.querySelector('.solve-result__time--pb')?.textContent).toBe('12.00+');
    expect(button.getAttribute('popovertarget')).toBe(tip.id);
    expect(tip.querySelectorAll('.record-badges__badge')).toHaveLength(2);
    expect(tip.textContent).toContain('Records broken');
  });

  it('has no button inside a label, nor without a record', () => {
    expect(render(['pb'], true).querySelector('button')).toBeNull();
    TestBed.resetTestingModule();
    const plain = render([]);
    expect(plain.querySelector('button')).toBeNull();
    expect(plain.querySelector('.solve-result__time--plus-two')).not.toBeNull();
  });
});
