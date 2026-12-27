import { Component, ElementRef, inject, input, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { SheetHandle } from '../../core/sheet-handle';
import { FaceColours } from '../cubes/cube';
import { CubeStage } from './cube-stage';

// The connected cube shown large, with a way to its solving page.
@Component({
  selector: 'app-cube-view',
  imports: [SheetHandle, TranslocoPipe, CubeStage],
  templateUrl: './cube-view.html',
  styleUrl: './cube-view.scss',
})
export class CubeView {
  readonly colours = input<FaceColours | null>(null);
  private readonly language = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open(): void {
    this.dialog().nativeElement.showModal();
  }

  isOpen(): boolean {
    return this.dialog().nativeElement.hasAttribute('open');
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected openSolve(): void {
    this.close();
    void this.router.navigateByUrl(`/${this.language.language()}/solve`);
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
