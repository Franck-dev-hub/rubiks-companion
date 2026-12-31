import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { CubeDrawing } from '../../shared/cube/cube-drawing';
import { SOLVED_FACELETS, turn } from '../../shared/cube/facelets';

// The superflip: every edge flipped, one of the cubes that need 20 moves, the most any cube takes.
export const SUPERFLIP = "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2";

// The timer as a visitor will meet it: the cube really is the one its scramble gives.
@Component({
  selector: 'app-solve-preview',
  imports: [CubeDrawing, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './solve-preview.html',
  styleUrl: './solve-preview.scss',
})
export class SolvePreview {
  protected readonly moves = SUPERFLIP.split(' ');
  protected readonly facelets = this.moves.reduce(turn, SOLVED_FACELETS);
  // Each time hides a date of the cube. Here, the winning time of the first world championship, in 1982.
  protected readonly time = '22.95';
  // The championships come back in 2003, the 20 moves are proven in 2010.
  protected readonly averages = [
    { label: 'ao5', value: '20.03' },
    { label: 'ao12', value: '20.10' },
  ];
  // The cube is invented in 1974.
  protected readonly best = '19.74';
}
