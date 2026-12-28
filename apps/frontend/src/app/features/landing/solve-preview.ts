import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubeDrawing } from '../../shared/cube/cube-drawing';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';
import { PREVIEW_SCRAMBLES } from './preview-scrambles';

// The timer as a visitor will meet it: the cube really is the one its scramble gives.
@Component({
  selector: 'app-solve-preview',
  imports: [CubeDrawing, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solve-preview.html',
  styleUrl: './solve-preview.scss',
})
export class SolvePreview {
  protected readonly moves =
    PREVIEW_SCRAMBLES[Math.floor(Math.random() * PREVIEW_SCRAMBLES.length)].split(' ');
  protected readonly facelets = this.moves.reduce(turn, SOLVED_FACELETS);
  protected readonly time = '17.84';
  protected readonly averages = [
    { label: 'ao5', value: '18.46' },
    { label: 'ao12', value: '19.58' },
  ];
  protected readonly best = '15.62';
}
