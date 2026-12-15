import { Injectable, computed, inject, signal } from '@angular/core';
import { Subject, Subscription } from 'rxjs';
import { CUBE_DRIVER, CubeDetails, CubeLink, CubeMove } from './cube-driver';
import { SOLVED_FACELETS, turn } from './facelets';
import { IDENTITY, Quaternion, conjugate, multiply } from './quaternion';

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
  readonly details = signal<CubeDetails>({});
  private readonly rotation = signal<Quaternion | null>(null);
  private readonly reference = signal(IDENTITY);
  // How the cube is turned since it was last recentred, null for a cube with no gyroscope.
  readonly orientation = computed(() => {
    const rotation = this.rotation();

    return rotation === null ? null : multiply(conjugate(this.reference()), rotation);
  });
  // Counts each time the state is taken whole rather than worked out from a move.
  readonly synced = signal(0);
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
      this.details.set(link.details);
      this.subscription = link.events.subscribe((event) => {
        switch (event.type) {
          case 'move':
            this.facelets.update((facelets) => turn(facelets, event.move));
            this.moves.next(event);
            break;
          case 'state':
            this.facelets.set(event.facelets);
            this.synced.update((count) => count + 1);
            break;
          case 'hardware':
            this.details.update((details) => ({ ...details, ...event.details }));
            break;
          case 'gyro':
            this.rotation.set(event.rotation);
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

  async markSolved(): Promise<void> {
    this.facelets.set(SOLVED_FACELETS);
    this.synced.update((count) => count + 1);
    await this.link?.markSolved();
  }

  recentre(): void {
    this.reference.set(this.rotation() ?? IDENTITY);
  }

  async disconnect(): Promise<void> {
    const link = this.link;
    this.close();
    this.status.set(this.driver.supported ? 'idle' : 'unsupported');
    await link?.disconnect();
  }

  private close(): void {
    this.rotation.set(null);
    this.reference.set(IDENTITY);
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
