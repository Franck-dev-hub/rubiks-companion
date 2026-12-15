import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

export interface CubeMove {
  move: string;
  // performance.now(), not Date.now(): the fit compares it with the cube's clock.
  hostMs: number;
  cubeMs: number | null;
}

export type CubeEvent =
  | ({ type: 'move' } & CubeMove)
  // 54 stickers, faces in URFDLB order, each read row by row.
  | { type: 'state'; facelets: string }
  | { type: 'battery'; percent: number }
  | { type: 'disconnected' };

export interface CubeLink {
  readonly name: string;
  readonly events: Observable<CubeEvent>;
  requestState(): Promise<void>;
  disconnect(): Promise<void>;
}

export type AddressPrompt = (cubeName: string) => Promise<string | null>;

export interface CubeDriver {
  readonly supported: boolean;
  connect(askAddress: AddressPrompt): Promise<CubeLink>;
}

export const CUBE_DRIVER = new InjectionToken<CubeDriver>('CubeDriver', {
  providedIn: 'root',
  factory: () => smartCubeDriver(),
});

function smartCubeDriver(): CubeDriver {
  return {
    supported: typeof navigator !== 'undefined' && 'bluetooth' in navigator,
    async connect(askAddress) {
      // Loaded on the first connection: most users have no smart cube.
      const { connectSmartCube } = await import('smartcube-web-bluetooth');
      const connection = await connectSmartCube({
        macAddressProvider: (device) => askAddress(device.name ?? ''),
      });
      const events = new Observable<CubeEvent>((subscriber) => {
        const subscription = connection.events$.subscribe((event) => {
          switch (event.type) {
            case 'MOVE':
              subscriber.next({
                type: 'move',
                move: event.move.trim(),
                hostMs: event.localTimestamp ?? event.timestamp,
                cubeMs: event.cubeTimestamp,
              });
              break;
            case 'FACELETS':
              subscriber.next({ type: 'state', facelets: event.facelets });
              break;
            case 'BATTERY':
              subscriber.next({ type: 'battery', percent: event.batteryLevel });
              break;
            case 'DISCONNECT':
              subscriber.next({ type: 'disconnected' });
              break;
          }
        });

        return () => subscription.unsubscribe();
      });

      return {
        name: connection.deviceName,
        events,
        requestState: async () => {
          if (connection.capabilities.facelets) {
            await connection.sendCommand({ type: 'REQUEST_FACELETS' });
          }
        },
        disconnect: () => connection.disconnect(),
      };
    },
  };
}
