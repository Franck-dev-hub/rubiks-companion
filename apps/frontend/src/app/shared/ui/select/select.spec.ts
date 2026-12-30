import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Select } from './select';

describe('Select', () => {
  let fixture: ComponentFixture<Select>;
  let element: HTMLElement;
  // jsdom has no popover.
  const show = vi.fn();
  const hide = vi.fn();

  beforeEach(() => {
    show.mockClear();
    hide.mockClear();
    HTMLElement.prototype.showPopover = show;
    HTMLElement.prototype.hidePopover = hide;
    fixture = TestBed.createComponent(Select);
    fixture.componentRef.setInput('label', 'Method');
    fixture.componentRef.setInput('value', 'cfop');
    fixture.componentRef.setInput('options', [
      { value: 'cfop', label: 'CFOP' },
      { value: 'roux', label: 'Roux' },
    ]);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  const button = () => element.querySelector('button')!;
  const toggled = (newState: string): void => {
    const event = new Event('toggle');
    Object.assign(event, { newState });
    element.querySelector('ul')!.dispatchEvent(event);
    fixture.detectChanges();
  };

  it('shows the current choice, and ticks it in the list', () => {
    expect(button().getAttribute('aria-label')).toBe('Method, CFOP');
    expect(element.querySelector('[aria-selected="true"]')?.textContent?.trim()).toBe('CFOP');
  });

  it('gives the choice made and closes', () => {
    element.querySelectorAll('li')[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe('roux');
    expect(button().textContent?.trim()).toBe('Roux');
    expect(hide).toHaveBeenCalled();
  });

  it('closes on the choice already made, and keeps it', () => {
    element.querySelectorAll('li')[0].click();

    expect(fixture.componentInstance.value()).toBe('cfop');
    expect(hide).toHaveBeenCalled();
  });

  it('does not open again on the press that closed it', () => {
    button().dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(show).toHaveBeenCalledOnce();

    toggled('open');
    expect(button().getAttribute('aria-expanded')).toBe('true');
    button().dispatchEvent(new Event('pointerdown'));
    toggled('closed');
    button().dispatchEvent(new MouseEvent('click', { detail: 1 }));

    expect(show).toHaveBeenCalledOnce();
  });

  it('keeps its keys from the page behind', () => {
    const outside = vi.fn();
    element.addEventListener('keydown', outside);
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    element.querySelector('ul')!.dispatchEvent(escape);

    expect(outside).not.toHaveBeenCalled();
    expect(escape.defaultPrevented).toBe(true);
    expect(hide).toHaveBeenCalled();
  });
});
