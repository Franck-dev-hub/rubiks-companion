import { Injectable, inject, signal } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { CUBE_DRIVER, CubeLink, CubeMove } from './cube-driver';
import { SOLVED_FACELETS, turn } from './facelets';

export type CubeStatus = 'unsupported' | 'idle' | 'connecting' | 'connected' | 'lost';

@Injectable({ providedIn: 'root' })
export class SmartCubeService {
  private readonly driver = inject(CUBE_DRIVER);
  private link: CubeLink | null = null;
  private subscription: Subscription | null = null;
  private answerAddress: ((address: string | null) => void) | null = null;

  readonly status = signal<CubeStatus>(this.driver.supported ? 'idle' : 'unsupported');
  readonly failed = signal(false);
  readonly name = signal<string | null>(null);
  readonly facelets = signal(SOLVED_FACELETS);
  readonly battery = signal<number | null>(null);
  readonly addressFor = signal<string | null>(null);
  readonly moves = new Subject<CubeMove>();

  async connect(): Promise<void> {
    if (this.status() === 'unsupported' || this.status() === 'connecting') {
      return;
    }
    this.close();
    this.status.set('connecting');
    this.failed.set(false);
    try {
      const link = await this.driver.connect(
        (cubeName) =>
          new Promise((resolve) => {
            this.answerAddress = resolve;
            this.addressFor.set(cubeName);
          }),
      );
      this.link = link;
      this.name.set(link.name);
      this.subscription = link.events.subscribe((event) => {
        switch (event.type) {
          case 'move':
            this.facelets.update((facelets) => turn(facelets, event.move));
            this.moves.next(event);
            break;
          case 'state':
            this.facelets.set(event.facelets);
            break;
          case 'battery':
            this.battery.set(event.percent);
            break;
          case 'disconnected':
            this.close();
            this.status.set('lost');
            break;
        }
      });
      this.status.set('connected');
      await link.requestState();
    } catch (error) {
      this.close();
      this.status.set('idle');
      // Closing the browser's device chooser is a choice, not a failure.
      this.failed.set(!(error instanceof DOMException && error.name === 'NotFoundError'));
    } finally {
      this.addressFor.set(null);
      this.answerAddress = null;
    }
  }

  giveAddress(address: string | null): void {
    this.addressFor.set(null);
    this.answerAddress?.(address);
  }

  async disconnect(): Promise<void> {
    const link = this.link;
    this.close();
    this.status.set(this.driver.supported ? 'idle' : 'unsupported');
    await link?.disconnect();
  }

  private close(): void {
    this.subscription?.unsubscribe();
    this.subscription = null;
    this.link = null;
  }
}

export function bluetoothAddress(text: string): string | null {
  const digits = text.trim().replace(/[:\-\s]/g, '');
  if (!/^[0-9a-fA-F]{12}$/.test(digits)) {
    return null;
  }

  return digits.toUpperCase().match(/../g)!.join(':');
}
