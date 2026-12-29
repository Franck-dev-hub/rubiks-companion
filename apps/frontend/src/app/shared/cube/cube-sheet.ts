import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { SheetHandle } from '../../core/sheet-handle';
import { platformOf } from './platform';
import { CubeViewMode, TimerSettingsService } from '../../core/timer-settings.service';
import { SmartCubeService, bluetoothAddress } from './smart-cube.service';
import { Thumb } from '../thumb/thumb';

@Component({
  selector: 'app-cube-sheet',
  imports: [SheetHandle, Thumb, TranslocoPipe],
  templateUrl: './cube-sheet.html',
  styleUrl: './cube-sheet.scss',
})
export class CubeSheet {
  protected readonly cube = inject(SmartCubeService);
  protected readonly settings = inject(TimerSettingsService);
  protected readonly cubeViews: { value: CubeViewMode; label: string }[] = [
    { value: 'flat', label: 'settings.smartCube.flat' },
    { value: '3d', label: 'settings.smartCube.threeD' },
  ];
  protected readonly address = signal('');
  protected readonly addressInvalid = signal(false);
  protected readonly platform = platformOf(navigator.userAgent);
  protected readonly detailRows = computed(() => {
    const { model, software, hardware, gyroscope, protocol, address } = this.cube.details();
    const rows = [
      { label: 'smartCube.model', value: model },
      { label: 'smartCube.software', value: software },
      { label: 'smartCube.hardware', value: hardware },
      { label: 'smartCube.protocol', value: protocol },
      { label: 'smartCube.address', value: address },
      {
        label: 'smartCube.gyroscope',
        value: gyroscope === undefined ? undefined : gyroscope ? '✓' : '✗',
      },
    ];

    return rows.filter((row): row is { label: string; value: string } => !!row.value);
  });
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

  protected connect(): void {
    this.address.set('');
    this.addressInvalid.set(false);
    void this.cube.connect();
  }

  protected giveAddress(event: SubmitEvent): void {
    event.preventDefault();
    const address = bluetoothAddress(this.address());
    this.addressInvalid.set(address === null);
    if (address !== null) {
      this.cube.giveAddress(address);
    }
  }

  protected onAddress(event: Event): void {
    this.address.set((event.target as HTMLInputElement).value);
    this.addressInvalid.set(false);
  }

  // A tap on the backdrop lands on the dialog itself, not on its content.
  protected onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
