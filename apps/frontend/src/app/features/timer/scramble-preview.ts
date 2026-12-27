import { Component, ElementRef, ViewEncapsulation, effect, inject, input } from '@angular/core';
import { FaceColours } from '../../shared/cubes/cube';
import { faceFill } from '../../shared/cubes/colour';
import { Puzzle } from '../../shared/cubes/events';
import { scrambleNet } from '../../shared/scramble/scramble-net';

// The scrambled puzzle laid flat as cubing.js draws it, in the cube's own colours.
@Component({
  selector: 'app-scramble-preview',
  template: '',
  styleUrl: './scramble-preview.scss',
  // The net is inserted by hand, out of Angular's reach: its styles must not be scoped.
  encapsulation: ViewEncapsulation.None,
  host: { class: 'scramble-preview', 'aria-hidden': 'true' },
})
export class ScramblePreview {
  readonly puzzle = input.required<Puzzle>();
  readonly scramble = input.required<string>();
  readonly colours = input<FaceColours | null>(null);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private drawing = 0;

  constructor() {
    effect(() => void this.draw(this.puzzle(), this.scramble(), this.colours()));
  }

  // The net is cubing.js's own markup, never user text: it is parsed, not bound, to keep its <use> links.
  private async draw(puzzle: Puzzle, scramble: string, colours: FaceColours | null): Promise<void> {
    const turn = ++this.drawing;
    const net = await scrambleNet(puzzle, scramble).catch(() => null);
    if (turn !== this.drawing) {
      return;
    }

    const host = this.host.nativeElement;
    if (net === null) {
      host.replaceChildren();
      return;
    }

    const svg = new DOMParser().parseFromString(net.svg, 'image/svg+xml').documentElement;
    svg.querySelector('title')?.remove();
    // The 3x3x3 net repeats the edges of the faces around U, faded: on a small net they read as stickers.
    svg.querySelectorAll('[data-copy-id]').forEach((copy) => copy.remove());
    svg.classList.add('scramble-preview__image');
    const empty = new Set(net.empty);
    for (const sticker of svg.querySelectorAll<SVGElement>('[id]')) {
      const face = net.faces[sticker.id];
      if (empty.has(sticker.id)) {
        sticker.remove();
      } else if (face !== undefined) {
        sticker.style.fill = faceFill(puzzle, colours, face);
        // Its own colour as outline closes the hairline seams between the shapes of a square-1 piece.
        if (puzzle === 'sq1') {
          sticker.style.stroke = sticker.style.fill;
          sticker.style.strokeWidth = '1';
        }
        // Two previews can be on the page at once: only the shared shapes keep their ids.
        sticker.removeAttribute('id');
      }
    }
    if (puzzle === 'sq1') {
      outlinePieces(svg, empty);
    }
    host.replaceChildren(document.importNode(svg, true));
  }
}

const SVG = 'http://www.w3.org/2000/svg';

// A square-1 piece is drawn in several shapes: a line marks only the sides between pieces.
function outlinePieces(svg: Element, empty: Set<string>): void {
  // The slice line runs past both layers: the middle layer already shows the slice.
  svg.querySelector('#DIAGONALS')?.remove();
  const lines: [Element, Element][] = [];
  for (const slot of svg.querySelectorAll('[id^="WEDGES-"]')) {
    const index = slot.id.slice('WEDGES-'.length);
    const isEmpty = (shape: number) => empty.has(`WEDGES-l${index}-o${shape}`);
    // In a slot's own frame the centre is at (96, 0), and its two sides end on the pieces' outer edge.
    // A corner is two slots: the side between its halves is not a gap.
    const sides: [number, number][] = [];
    if (!isEmpty(7)) {
      sides.push([25.72, 70.28]);
    }
    if (!isEmpty(8)) {
      sides.push([70.28, 96]);
    }
    if (isEmpty(6)) {
      sides.push([25.72, 70.28], [70.28, 96]);
    }
    const frame = document.createElementNS(SVG, 'g');
    frame.setAttribute('transform', slot.getAttribute('transform') ?? '');
    for (const [x, y] of sides) {
      const gap = document.createElementNS(SVG, 'line');
      gap.setAttribute('x1', '96');
      gap.setAttribute('y1', '0');
      gap.setAttribute('x2', String(x));
      gap.setAttribute('y2', String(y));
      gap.setAttribute('class', 'scramble-preview__gap');
      frame.append(gap);
    }
    lines.push([slot.parentElement as Element, frame]);
  }
  // Drawn once every slot is, so no neighbouring piece covers them.
  for (const [layer, frame] of lines) {
    layer.append(frame);
  }
}
