import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { TOUCH_SCREEN } from '../../../core/touch-screen';
import { CubesService } from '../../../shared/cubes/cubes.service';
import { Penalty } from '../../../shared/solves/solve';
import { formatCentiseconds, formatResult, resultOf } from '../../../shared/solves/solve-time';
import { SolvesService } from '../../../shared/solves/solves.service';
import { Thumb } from '../../../shared/thumb/thumb';
import { ScrambleState } from '../scramble/scramble-state.service';
import { digitsOf, showDigits, timeOf } from './time-digits';

// A time measured elsewhere, typed in place of the timer.
@Component({
  selector: 'app-typed-time',
  imports: [Thumb, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './typed-time.html',
  styleUrl: './typed-time.scss',
})
export class TypedTime {
  private readonly cubes = inject(CubesService);
  private readonly solves = inject(SolvesService);
  private readonly scramble = inject(ScrambleState);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  private readonly digits = signal('');
  private readonly asked = signal(false);
  protected readonly penalty = signal<Penalty>('none');
  protected readonly penalties: { value: Penalty; label: string }[] = [
    { value: 'none', label: 'timer.typedTime.none' },
    { value: '+2', label: 'timer.plusTwo' },
    { value: 'DNF', label: 'timer.dnf' },
  ];

  protected readonly shown = computed(() => showDigits(this.digits()));
  protected readonly placeholder = formatCentiseconds(0);
  protected readonly ready = computed(() => this.cubes.cube() !== null && !this.scramble.awaited());
  protected readonly error = computed(() => {
    if (this.digits() === '') {
      return this.asked() ? 'timer.typedTime.empty' : null;
    }

    return timeOf(this.digits()) === null ? 'timer.typedTime.impossible' : null;
  });
  // Shown over the digits typed, as the timer shows a solve with its penalty.
  protected readonly result = computed(() => {
    const time = timeOf(this.digits());

    return this.digits() === '' || time === null || this.penalty() === 'none'
      ? null
      : formatResult(resultOf(time * 10, this.penalty())) + (this.penalty() === '+2' ? '+' : '');
  });

  constructor() {
    // On a phone, the keyboard would cover the scramble before it is read.
    if (!inject(TOUCH_SCREEN)) {
      afterNextRender(() => this.field().nativeElement.focus());
    }
  }

  protected type(): void {
    const field = this.field().nativeElement;
    this.digits.set(digitsOf(field.value));
    this.asked.set(false);
    // Written at once: a character that is not a digit changes no signal, and would stay.
    field.value = this.shown();
  }

  // The digits come in from the right: a caret left in the middle would insert one there.
  protected toEnd(): void {
    const field = this.field().nativeElement;
    if (field.selectionStart === field.selectionEnd) {
      field.setSelectionRange(field.value.length, field.value.length);
    }
  }

  protected save(event: Event): void {
    event.preventDefault();
    const time = timeOf(this.digits());
    if (this.digits() === '' || time === null) {
      this.asked.set(true);
      this.field().nativeElement.focus();

      return;
    }
    if (!this.ready()) {
      return;
    }

    // Read before startAfresh clears it.
    const scramble = this.scramble.scrambleOfSolve();
    this.scramble.startAfresh();
    void this.solves.add({ scramble, timeMs: time * 10, penalty: this.penalty(), source: 'typed' });
    this.digits.set('');
    this.asked.set(false);
    this.penalty.set('none');
    this.field().nativeElement.focus();
  }
}
