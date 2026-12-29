import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Thumb } from './thumb';

@Component({
  imports: [Thumb],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div appThumb>
      @for (each of [0, 1]; track each) {
        <button type="button" [attr.aria-pressed]="chosen() === each">{{ each }}</button>
      }
    </div>
  `,
})
class Host {
  readonly chosen = signal<number | null>(0);
}

// jsdom lays nothing out: each button gets a place of its own.
function layOut(root: HTMLElement): void {
  root.querySelectorAll('button').forEach((button, index) => {
    Object.defineProperty(button, 'offsetLeft', { value: 4 + index * 60 });
    Object.defineProperty(button, 'offsetWidth', { value: 60 + index * 20 });
  });
}

describe('Thumb', () => {
  it('glides under the choice just pressed', async () => {
    const fixture = TestBed.createComponent(Host);
    const root: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    layOut(root);
    const group = root.querySelector<HTMLElement>('div')!;
    expect(group.classList).toContain('thumb-still');

    fixture.componentInstance.chosen.set(1);
    await fixture.whenStable();

    expect(group.style.getPropertyValue('--thumb-x')).toBe('64px');
    expect(group.style.getPropertyValue('--thumb-width')).toBe('80px');
    expect(group.classList).not.toContain('thumb-still');
  });

  it('shows nothing while no choice is pressed', async () => {
    const fixture = TestBed.createComponent(Host);
    const root: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    layOut(root);
    fixture.componentInstance.chosen.set(1);
    await fixture.whenStable();

    fixture.componentInstance.chosen.set(null);
    await fixture.whenStable();

    expect(root.querySelector('div')!.style.getPropertyValue('--thumb-width')).toBe('0px');
  });
});
